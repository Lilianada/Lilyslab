import fs from 'fs';
import { isAiEdited } from "@/components/garden/AiEditedBadge";
import path from 'path';
import matter from 'gray-matter';
import { z } from 'zod';
import { read } from 'zod-matter';
import { safeFormatDate } from '@/lib/utils';
import { ArrowRight } from 'lucide-react';
import NotesTagFilterClient from './NotesTagFilterClient';
import { topicFor } from '@/lib/garden/topics';

// Define schema for front matter validation
const NoteMetaSchema = z.object({
  title: z.string().optional(),
  createdAt: z.union([
    z.string(),
    z.coerce.date().refine(
      (val) => !isNaN(val.getTime()),
      { message: "Invalid date format" }
    )
  ]).optional(),
  date: z.union([
    z.string(),
    z.coerce.date().refine(
      (val) => !isNaN(val.getTime()),
      { message: "Invalid date format" }
    )
  ]).optional(),
  lastUpdated: z.union([
    z.string(),
    z.coerce.date().refine(
      (val) => !isNaN(val.getTime()),
      { message: "Invalid date format" }
    )
  ]).optional(),
  type: z.string().optional(),
  published: z.boolean().optional(),
  aiEdited: z.boolean().optional(),
  ai: z.string().optional(),
  // An empty `tags:` line reads as null; treat it as no tags.
  tags: z.array(z.string()).nullish()
});

interface NoteMeta {
  title: string;
  createdAt: string;
  lastUpdated: string;
  type: string;
  slug: string;
  tags?: string[];
  locked: boolean;
  aiEdited: boolean;
  topicId: string;
}

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function getSafeData(raw: string): { title?: string; date?: string } {
  try {
    const { data } = matter(raw);
    return data;
  } catch (error) {
    console.error('Error parsing front matter');
    return {};
  }
}


export const metadata = {
  title: "Notes",
  description:
    "Short, loose notes by Lilian Ada on writing, the indie web, creativity and whatever she's thinking about, tended over time.",
  alternates: { canonical: "/garden/notes" },
};

export default function NotesPage() {
  const notesDir = path.join(process.cwd(), 'Content/notes');
  const files = fs.readdirSync(notesDir);

  const notes: NoteMeta[] = files
    .filter(f => f.endsWith('.md'))
    .filter(f => f !== 'README.md') // Skip README files
    .flatMap(filename => {
      try {
        const filePath = path.join(notesDir, filename);
        const raw = fs.readFileSync(filePath, 'utf8');
        const data = getSafeData(raw);
        // Try to parse and validate frontmatter, skip if ZodError or invalid date
        try {
          const result = read(filePath, NoteMetaSchema);
          
          // published: false notes are listed with a lock, but can't be opened
          const locked = result.data.published === false;

          // Use our centralized date formatting utility
          // Determine the best date to use - prefer createdAt then fall back to date
          const dateValue = result.data.createdAt || result.data.date;
          const createdAtStr = safeFormatDate(dateValue).split('T')[0]; // Get just YYYY-MM-DD part
          
          // If lastUpdated is available use it, otherwise use createdAt
          const lastUpdatedStr = result.data.lastUpdated ? 
                                safeFormatDate(result.data.lastUpdated).split('T')[0] : 
                                createdAtStr;
          
          const validated = {
            title: result.data.title || filename.replace(/\.md$/, ''),
            createdAt: createdAtStr,
            lastUpdated: lastUpdatedStr,
            type: result.data.type || 'seedling',
            slug: filename.replace(/\.md$/, ''),
            tags: result.data.tags || [],
            locked,
            aiEdited: isAiEdited(result.data),
            topicId: topicFor(result.data.tags || []).id,
          };
          return [validated];
        } catch (zodErr) {
          console.error(`Skipping invalid file (bad date or metadata): ${filename}`, zodErr);
          return [];
        }
      } catch (error) {
        console.error(`Skipping unreadable file: ${filename}`, error);
        return [];
      }
    });

  // Sort and group notes by year and month using createdAt
  // Grouped by when each note was last tended, most recent first, not when it was written.
  const grouped = notes
    .sort((a, b) => b.lastUpdated.localeCompare(a.lastUpdated))
    .reduce((acc, note) => {
      const [year, month, day] = note.lastUpdated.split('-');
      if (!year || !month || !day) return acc; // Skip invalid dates

      // Format date as MM-DD
      const formattedDate = `${year}-${month}-${day}`;
      
      // Create year-month key for grouping (e.g. "2025-05")
      const yearMonthKey = `${year}-${month}`;
      
      // If this year doesn't exist in the accumulator yet, create it
      if (!acc[year]) {
        acc[year] = {};
      }
      
      // If this month doesn't exist in this year yet, create it
      if (!acc[year][month]) {
        acc[year][month] = [];
      }
      
      // Add the note to the appropriate year and month group
      acc[year][month].push({
        ...note,
        displayDate: formattedDate,
        fullDate: note.lastUpdated
      });
      
      return acc;
    }, {} as Record<string, Record<string, (NoteMeta & { displayDate: string; fullDate: string })[]>>);

  // Create flat array of all notes with display date for the client component
  const allNotesWithDisplayDate = notes.map(note => ({
    ...note,
    displayDate: note.lastUpdated,
    fullDate: note.lastUpdated
  }));

  return (
    <div className="min-h-screen animate-fade-in">
      <div className="container max-w-3xl mx-auto px-0 sm:px-4 pt-16 pb-8">
        <header className="mb-12">
          <span className="text-2xl animate-spin">✳︎</span>
          <h1 className="mb-2 text-2xl font-semibold">Notes</h1>
          <div className="flex flex-col text-xs text-muted-foreground page-meta">
            <div>Created: 2025-04-20</div>
            <div>Last updated: 2025-06-13</div>
            <div>Inspired by: Digital gardens</div>
          </div>
          <p className="text-sm text-muted-foreground mt-2">
            A collection of budding thoughts, musings, and reflections.
          </p>
        </header>

        {/* Notes Grid Layout with Tag Filtering */}
        <NotesTagFilterClient grouped={grouped} allNotes={allNotesWithDisplayDate} />

        {/* Topics List Section */}
        <div className="mt-16 pt-8 border-t border-border/50">
          <div className="mb-6">
            <h3 className="text-sm font-semibold mb-2">Future Topics</h3>
            <p className="text-xs text-muted-foreground">
              Topics I'm planning to explore and write about.
            </p>
          </div>
          
          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {[
              "Atomic Notes", 
              "Budding Notes",
              "Content Curation",
              "Digital Library",
              "Evergreen Notes",
              "How to Create Your Digital Garden",
              "Journaling",
              "Minimalism",
              "Personal wiki"
            ].map((topic, index) => (
              <div
                key={index}
                className="p-3 rounded-md bg-muted/20 border border-dashed border-muted-foreground/20"
              >
                <span className="text-xs text-muted-foreground">
                  {topic}
                </span>
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
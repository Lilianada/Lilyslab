import fs from 'fs';
import path from 'path';
import matter from 'gray-matter';

const booksDirectory = path.join(process.cwd(), 'Content/bookshelf');

export interface Book {
  id: string;
  title: string;
  author: string;
  status: 'read' | 'reading' | 'to-read';
  date: string;
  rating?: number;
  pages?: string | number;
  genre?: string[];
  tags?: string[];
  publish: boolean;
  url?: string;
  image?: string;  // Optional URL to book cover image
}

function getFolderStatus(folder: string): Book['status'] {
  switch (folder) {
    case 'read': return 'read';
    case 'current-reads': return 'reading';
    case 'to-be-read': return 'to-read';
    default: throw new Error(`Unknown folder status: ${folder}`);
  }
}

export function getAllBooks(): Book[] {
  const folders = ['read', 'current-reads', 'to-be-read'];
  const books: Book[] = [];

  for (const folder of folders) {
    const folderPath = path.join(booksDirectory, folder);
    if (!fs.existsSync(folderPath)) continue;

    const files = fs.readdirSync(folderPath)
      .filter(file => file.endsWith('.md'));

    for (const file of files) {
      const filePath = path.join(folderPath, file);
      const fileContents = fs.readFileSync(filePath, 'utf8');
      // A typo in one book's front matter (like a field listed twice) skips that
      // book instead of breaking the whole bookshelf.
      let data: Record<string, any>;
      try {
        data = matter(fileContents).data;
      } catch (error) {
        console.error(`Skipping ${folder}/${file}: its front matter can't be read.`, error);
        continue;
      }

      // Skip if explicitly marked as not published
      if (data.publish === false) continue;

      const slug = file.replace(/\.md$/, '');
      books.push({
        id: slug,
        title: data.title,
        author: data.author,
        status: getFolderStatus(folder),
        date: data.date,
        rating: data.rating,
        pages: data.pages,
        genre: Array.isArray(data.genre) ? data.genre : data.genre ? [data.genre] : undefined,
        tags: Array.isArray(data.tags) ? data.tags : data.tags ? [data.tags] : undefined,
        publish: true,
        url: data.url,
        image: data.image
      });
    }
  }

  // Sort by date, newest first
  return books.sort((a, b) => {
    if (!a.date) return 1;
    if (!b.date) return -1;
    return new Date(b.date).getTime() - new Date(a.date).getTime();
  });
}

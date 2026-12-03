import { NextResponse } from "next/server";
import { z } from "zod";
import { adminDb } from "@/lib/firebase/admin";
import { FieldValue } from "firebase-admin/firestore";

const SubmissionSchema = z.object({
  title: z.string().trim().min(1).max(200),
  url: z.string().trim().url().regex(/^https?:\/\//i).max(500),
  category: z.string().trim().min(1).max(50),
  // A line about the site, shown in the CTRL Room inbox.
  notes: z.string().trim().max(280).optional(),
  // A hidden field people never see. Bots fill it in.
  website: z.string().optional(),
});

// Saved to Firestore because the filesystem is read-only once deployed.
export async function POST(request: Request) {
  let submission: z.infer<typeof SubmissionSchema>;
  try {
    submission = SubmissionSchema.parse(await request.json());
  } catch {
    return NextResponse.json({ error: "Please check the title and link and try again" }, { status: 400 });
  }

  const { website, notes, ...fields } = submission;
  // Tell bots it worked, and keep nothing.
  if (website) return NextResponse.json({ message: "Submission saved successfully" });

  try {
    await adminDb().collection("webroll-submissions").add({
      ...fields,
      ...(notes ? { notes } : {}),
      createdAt: FieldValue.serverTimestamp(),
      reviewed: false,
    });
    return NextResponse.json({ message: "Submission saved successfully" });
  } catch (error) {
    console.error("Error saving webroll submission:", error);
    return NextResponse.json({ error: "Failed to save submission" }, { status: 500 });
  }
}

// lib/document.ts
// Generate .docx files using docx library

import {
  Document,
  Packer,
  Paragraph,
  TextRun,
  HeadingLevel,
  AlignmentType,
  UnderlineType,
  NumberFormat,
} from 'docx';
import { writeFile } from 'fs/promises';
import { join } from 'path';

interface Chapter {
  title: string;
  content: string;
  keyPoints: string[];
  discussionQuestions: string[];
}

interface EbookData {
  title: string;
  author?: string;
  chapters: Chapter[];
  scriptureReferences: string[];
}

export async function generateDocxEbook(
  data: EbookData,
  outputPath: string
): Promise<string> {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          // Title Page
          new Paragraph({
            text: data.title,
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),
          
          ...(data.author
            ? [
                new Paragraph({
                  text: `By ${data.author}`,
                  alignment: AlignmentType.CENTER,
                  spacing: { after: 800 },
                }),
              ]
            : []),

          // Page break before content
          new Paragraph({
            text: '',
            pageBreakBefore: true,
          }),

          // Table of Contents
          new Paragraph({
            text: 'Table of Contents',
            heading: HeadingLevel.HEADING_1,
            spacing: { after: 200 },
          }),

          ...data.chapters.map(
            (chapter, index) =>
              new Paragraph({
                text: `${index + 1}. ${chapter.title}`,
                spacing: { after: 100 },
              })
          ),

          // Page break before chapters
          new Paragraph({
            text: '',
            pageBreakBefore: true,
          }),

          // Chapters
          ...data.chapters.flatMap((chapter, chapterIndex) => [
            // Chapter Title
            new Paragraph({
              text: `Chapter ${chapterIndex + 1}: ${chapter.title}`,
              heading: HeadingLevel.HEADING_1,
              spacing: { before: 400, after: 200 },
            }),

            // Chapter Content (split into paragraphs)
            ...chapter.content.split('\n\n').map(
              paragraph =>
                new Paragraph({
                  text: paragraph.trim(),
                  spacing: { after: 200 },
                })
            ),

            // Key Points Section
            new Paragraph({
              text: 'Key Points',
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 400, after: 200 },
            }),

            ...chapter.keyPoints.map(
              point =>
                new Paragraph({
                  text: point,
                  bullet: { level: 0 },
                  spacing: { after: 100 },
                })
            ),

            // Discussion Questions Section
            new Paragraph({
              text: 'Discussion Questions',
              heading: HeadingLevel.HEADING_2,
              spacing: { before: 400, after: 200 },
            }),

            ...chapter.discussionQuestions.map(
              (question, qIndex) =>
                new Paragraph({
                  text: `${qIndex + 1}. ${question}`,
                  spacing: { after: 100 },
                })
            ),

            // Page break after each chapter
            new Paragraph({
              text: '',
              pageBreakBefore: true,
            }),
          ]),

          // Scripture References Section
          new Paragraph({
            text: 'Scripture References',
            heading: HeadingLevel.HEADING_1,
            spacing: { before: 400, after: 200 },
          }),

          ...data.scriptureReferences.map(
            ref =>
              new Paragraph({
                text: ref,
                spacing: { after: 100 },
              })
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  await writeFile(outputPath, buffer);

  return outputPath;
}

export async function generateTranscriptionDoc(
  transcription: string,
  sermonTitle: string,
  outputPath: string
): Promise<string> {
  const doc = new Document({
    sections: [
      {
        properties: {},
        children: [
          new Paragraph({
            text: `Sermon Transcription: ${sermonTitle}`,
            heading: HeadingLevel.TITLE,
            alignment: AlignmentType.CENTER,
            spacing: { after: 400 },
          }),

          new Paragraph({
            text: `Generated: ${new Date().toLocaleDateString()}`,
            alignment: AlignmentType.CENTER,
            spacing: { after: 800 },
          }),

          ...transcription.split('\n\n').map(
            paragraph =>
              new Paragraph({
                text: paragraph.trim(),
                spacing: { after: 200 },
              })
          ),
        ],
      },
    ],
  });

  const buffer = await Packer.toBuffer(doc);
  await writeFile(outputPath, buffer);

  return outputPath;
}

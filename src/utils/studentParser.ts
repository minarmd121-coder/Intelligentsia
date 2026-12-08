import { Student } from '../types';

export interface ParsedStudentRow {
  name: string;
  roll: string;
  studentId: string;
  className?: string;
  section?: string;
  fatherName?: string;
  motherName?: string;
  group?: string;
  phone?: string;
  rawText?: string;
}

/**
 * Extracts student records from raw text lines
 */
export function parseStudentText(
  rawText: string,
  defaultClass: string = 'NURSERY (BM-MID)',
  defaultSection: string = 'BANGLA MEDIUM',
  defaultSession: string = '2026',
  defaultGroup: string = 'COMMON'
): Student[] {
  if (!rawText || !rawText.trim()) return [];

  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  const students: Student[] = [];

  // Check if first line is a header like: Roll, Name, Student ID, Class...
  let startIndex = 0;
  if (lines.length > 0) {
    const firstLineLower = lines[0].toLowerCase();
    if (
      firstLineLower.includes('name') ||
      firstLineLower.includes('roll') ||
      firstLineLower.includes(' ') ||
      firstLineLower.includes(' ') ||
      firstLineLower.includes('id')
    ) {
      startIndex = 1;
    }
  }

  for (let i = startIndex; i < lines.length; i++) {
    const line = lines[i];

    // Case 1: Tab-separated or comma-separated
    let parts: string[] = [];
    if (line.includes('\t')) {
      parts = line.split('\t').map((p) => p.trim());
    } else if (line.includes(',')) {
      parts = line.split(',').map((p) => p.trim());
    } else if (line.includes('|')) {
      parts = line.split('|').map((p) => p.trim());
    }

    let roll = '';
    let name = '';
    let studentId = '';
    let fatherName = '';
    let motherName = '';
    let className = defaultClass;
    let section = defaultSection;
    let group = defaultGroup;

    if (parts.length >= 2) {
      // If first part is a number -> roll
      if (/^\d+$/.test(parts[0])) {
        roll = parts[0];
        name = parts[1];
        if (parts[2]) {
          studentId = parts[2];
        } else {
          studentId = defaultSession + (roll.padStart(4, '0'));
        }
        if (parts[3]) fatherName = parts[3];
        if (parts[4]) motherName = parts[4];
        if (parts[5]) className = parts[5];
        if (parts[6]) section = parts[6];
      } else {
        // Name might be first
        name = parts[0];
        roll = parts[1] || String(students.length + 1);
        studentId = parts[2] || defaultSession + (roll.padStart(4, '0'));
        if (parts[3]) fatherName = parts[3];
        if (parts[4]) motherName = parts[4];
      }
    } else {
      // Key-value parsing (e.g. Roll: 1, Name: Shrish, ID: 25100025)
      const rollMatch = line.match(/(?:roll| )[\s:=-]+([0-9A-Za-z]+)/i);
      const nameMatch = line.match(/(?:name| )[\s:=-]+([^,;\n]+)/i);
      const idMatch = line.match(/(?:id| )[\s:=-]+([0-9A-Za-z]+)/i);
      const fatherMatch = line.match(/(?:father| )[\s:=-]+([^,;\n]+)/i);
      const motherMatch = line.match(/(?:mother| )[\s:=-]+([^,;\n]+)/i);

      if (nameMatch) {
        name = nameMatch[1].trim();
        roll = rollMatch ? rollMatch[1].trim() : String(students.length + 1);
        studentId = idMatch ? idMatch[1].trim() : defaultSession + (roll.padStart(4, '0'));
        fatherName = fatherMatch ? fatherMatch[1].trim() : '';
        motherName = motherMatch ? motherMatch[1].trim() : '';
      } else {
        // Numbered list format: e.g. "1. ZARIYAT AMAYRAH SHRISH - 25100025" or "1 ZARIYAT AMAYRAH SHRISH"
        const listMatch = line.match(/^(\d+)[\.\)\s-]+(.+)$/);
        if (listMatch) {
          roll = listMatch[1].trim();
          const remainder = listMatch[2].trim();
          if (remainder.includes('-')) {
            const remParts = remainder.split('-');
            name = remParts[0].trim();
            studentId = remParts[1].trim();
          } else {
            name = remainder;
            studentId = defaultSession + (roll.padStart(4, '0'));
          }
        } else {
          // Just a name line
          name = line;
          roll = String(students.length + 1);
          studentId = defaultSession + (roll.padStart(4, '0'));
        }
      }
    }

    if (name) {
      students.push({
        id: 'std-' + Date.now() + '-' + Math.random().toString(36).substring(2, 7),
        name: name.toUpperCase(),
        roll: roll || String(students.length + 1),
        studentId: studentId || (defaultSession + (roll || String(students.length + 1)).padStart(4, '0')),
        className: className || defaultClass,
        section: section || defaultSection,
        group: group || defaultGroup,
        session: defaultSession,
        fatherName: fatherName || 'GUARDIAN OF ' + name.toUpperCase(),
        motherName: motherName || '',
        photoUrl: '',
        createdAt: new Date().toISOString(),
      });
    }
  }

  return students;
}

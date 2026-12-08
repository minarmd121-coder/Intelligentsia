import html2pdf from 'html2pdf.js';
import { ComputedExamResult, SchoolSettings } from '../types';

/**
 * Generates and downloads a Result Card as a high-quality PDF.
 */
export function exportCardToPDF(studentName: string) {
  const element = document.getElementById('printable-root') || 
                  document.getElementById('printable-root-marks-entry') || 
                  document.getElementById('printable-root-dashboard');
  if (!element) {
    window.print();
    return;
  }
  const opt = {
    margin: [6, 8, 6, 8] as [number, number, number, number],
    filename: `${studentName.replace(/\s+/g, '_')}_Result_Card.pdf`,
    image: { type: 'jpeg' as const, quality: 0.98 },
    html2canvas: { scale: 2, useCORS: true, logging: false },
    jsPDF: { unit: 'mm' as const, format: 'a4' as const, orientation: 'portrait' as const }
  };
  try {
    html2pdf().set(opt).from(element).save().catch(() => {
      window.print();
    });
  } catch {
    window.print();
  }
}

/**
 * Replaced Word export with PDF export for user preference.
 */
export function exportCardToWord(computed: ComputedExamResult, settings: SchoolSettings) {
  exportCardToPDF(computed.student.name);
}

/**
 * Triggers browser print dialog.
 */
export function triggerPrint() {
  window.print();
}

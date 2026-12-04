import jsPDF from 'jspdf';
import { StudentProfile } from '../types';

const COLORS = {
  ink: [15, 23, 42] as [number, number, number],
  muted: [100, 116, 139] as [number, number, number],
  indigo: [79, 70, 229] as [number, number, number],
  border: [199, 210, 254] as [number, number, number],
  pale: [248, 250, 255] as [number, number, number],
  white: [255, 255, 255] as [number, number, number],
};
// Match the browser's system sans, serif display, and monospace detail styles.
const FONTS = { sans: 'helvetica', serif: 'times', mono: 'courier' } as const;

function drawAwardMark(doc: jsPDF, centerX: number, centerY: number) {
  doc.setDrawColor(...COLORS.white);
  doc.setLineWidth(0.9);
  doc.circle(centerX, centerY - 1.2, 2.7, 'S');
  doc.line(centerX - 1.8, centerY + 0.8, centerX - 2.5, centerY + 5.3);
  doc.line(centerX - 2.5, centerY + 5.3, centerX, centerY + 3.8);
  doc.line(centerX, centerY + 3.8, centerX + 2.5, centerY + 5.3);
  doc.line(centerX + 2.5, centerY + 5.3, centerX + 1.8, centerY + 0.8);
}

function drawCheckBadge(doc: jsPDF, x: number, y: number, label: string, value: number) {
  const text = `${label}: ${Math.round(Number(value) || 0)}%`;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  const width = doc.getTextWidth(text) + 14;
  doc.setFillColor(...COLORS.white);
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.roundedRect(x, y, width, 9, 4.5, 4.5, 'FD');

  doc.setDrawColor(...COLORS.indigo);
  doc.setLineWidth(0.35);
  doc.circle(x + 4.3, y + 4.5, 1.65, 'S');
  doc.line(x + 3.5, y + 4.5, x + 4.1, y + 5.1);
  doc.line(x + 4.1, y + 5.1, x + 5.2, y + 3.8);
  doc.setTextColor(51, 65, 85);
  doc.text(text, x + 7.2, y + 5.7);
  return width;
}

export function generateCertificatePDF(student: StudentProfile) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const width = 297;
  const height = 210;
  const score = Math.max(0, Math.min(100, Number(student.placementReadinessScore) || 0));
  const interviewScore = Math.round((Number(student.metrics.communication || 0)
    + Number(student.metrics.techInterview || 0) + Number(student.metrics.hrInterview || 0)) / 3);

  // Soft certificate canvas, double frame, and the cropped corner ornament from the preview.
  doc.setFillColor(...COLORS.pale);
  doc.rect(0, 0, width, height, 'F');
  doc.setFillColor(238, 242, 255);
  doc.circle(width - 11, 7, 34, 'F');
  doc.setFillColor(...COLORS.pale);
  doc.circle(width - 11, 7, 25, 'F');
  doc.setDrawColor(199, 210, 254);
  doc.setLineWidth(1.1);
  doc.roundedRect(3.5, 3.5, width - 7, height - 7, 7, 7, 'S');
  doc.setDrawColor(224, 231, 255);
  doc.setLineWidth(0.45);
  doc.roundedRect(6.5, 6.5, width - 13, height - 13, 6, 6, 'S');

  // Award mark.
  doc.setFillColor(...COLORS.indigo);
  doc.roundedRect(width / 2 - 8.2, 13.2, 16.4, 16.4, 4, 4, 'F');
  drawAwardMark(doc, width / 2, 20.5);

  // Certificate title block.
  doc.setTextColor(...COLORS.indigo);
  doc.setFont(FONTS.sans, 'bold');
  doc.setFontSize(8.5);
  doc.text('CERTIFICATE OF PLACEMENT READINESS', width / 2, 40.5, { align: 'center', charSpace: 0.45 });

  doc.setTextColor(...COLORS.ink);
  doc.setFont(FONTS.serif, 'bold');
  doc.setFontSize(30);
  doc.text('TalentEdge 40-Day Placement Accelerator', width / 2, 54, { align: 'center', maxWidth: 255 });

  doc.setFont(FONTS.sans, 'bold');
  doc.setFontSize(11);
  doc.setTextColor(...COLORS.indigo);
  doc.text('Placement Readiness Program', width / 2, 63, { align: 'center' });
  doc.setFont(FONTS.sans, 'normal');
  doc.setFontSize(9);
  doc.setTextColor(...COLORS.muted);
  doc.text('Presented by the TalentEdge Training Program', width / 2, 69, { align: 'center' });

  // Recipient and qualification details.
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text('THIS CERTIFICATE IS AWARDED TO', width / 2, 82, { align: 'center', charSpace: 0.35 });

  doc.setFont(FONTS.sans, 'bold');
  doc.setFontSize(26);
  doc.setTextColor(...COLORS.ink);
  doc.text(student.name || 'Student name', width / 2, 93, { align: 'center', maxWidth: 235 });
  doc.setDrawColor(99, 102, 241);
  doc.setLineWidth(0.55);
  doc.line(82, 97, 215, 97);

  doc.setFont(FONTS.mono, 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(...COLORS.muted);
  doc.text(`Roll No: ${student.rollNo || '—'}  ·  ${student.college || 'College'}`, width / 2, 104, { align: 'center', maxWidth: 245 });

  doc.setFont(FONTS.serif, 'normal');
  doc.setFontSize(11.5);
  doc.setTextColor(71, 85, 105);
  doc.text('for meeting the minimum placement readiness qualification score of 70% in the TalentEdge placement readiness program.', width / 2, 117, { align: 'center', maxWidth: 250 });

  doc.setFont(FONTS.sans, 'bold');
  doc.setFontSize(17);
  doc.setTextColor(...COLORS.indigo);
  doc.text(`Placement readiness score: ${Math.round(score)}%`, width / 2, 128, { align: 'center' });

  // Skill summary badges.
  const badges = [
    ['Coding & DSA', student.metrics.coding],
    ['Aptitude', student.metrics.aptitude],
    ['Interview skills', interviewScore],
  ] as const;
  const widths = badges.map(([label, value]) => {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    return doc.getTextWidth(`${label}: ${Math.round(Number(value) || 0)}%`) + 14;
  });
  const gap = 2.5;
  let badgeX = (width - widths.reduce((sum, current) => sum + current, 0) - gap * (widths.length - 1)) / 2;
  badges.forEach(([label, value], index) => {
    badgeX += drawCheckBadge(doc, badgeX, 135.5, label, Number(value)) + gap;
  });

  // Signature labels.
  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.3);
  doc.line(68, 159.5, 139, 159.5);
  doc.line(158, 159.5, 229, 159.5);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(51, 65, 85);
  doc.text('TalentEdge', 103.5, 157, { align: 'center' });
  doc.text(student.college || 'College', 193.5, 157, { align: 'center', maxWidth: 68 });
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('TRAINING PROGRAM', 103.5, 164, { align: 'center' });
  doc.text('PLACEMENT CELL', 193.5, 164, { align: 'center' });

  // Footer line and issue date mirror the on-screen artwork.
  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(0.3);
  doc.line(16, 174, width - 16, 174);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(148, 163, 184);
  doc.text('TalentEdge · Placement Accelerator', 16, 181, { align: 'left' });
  doc.text(`Issued ${new Date().toLocaleDateString('en-IN')}`, width - 16, 181, { align: 'right' });

  const safeName = (student.name || 'student').trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'student';
  doc.save(`talentedge-placement-certificate-${safeName}.pdf`);
}

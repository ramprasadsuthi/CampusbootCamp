import jsPDF from 'jspdf';
import { StudentProfile } from '../types';

export function generateCertificatePDF(student: StudentProfile) {
  const doc = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });
  const width = 297;
  const height = 210;
  const score = Math.max(0, Math.min(100, Number(student.placementReadinessScore) || 0));

  doc.setFillColor(248, 250, 255);
  doc.rect(0, 0, width, height, 'F');
  doc.setDrawColor(79, 70, 229);
  doc.setLineWidth(1.2);
  doc.rect(10, 10, width - 20, height - 20);
  doc.setDrawColor(165, 180, 252);
  doc.setLineWidth(0.35);
  doc.rect(14, 14, width - 28, height - 28);

  doc.setFillColor(79, 70, 229);
  doc.circle(width / 2, 34, 9, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(13);
  doc.text('TE', width / 2, 38.5, { align: 'center' });

  doc.setTextColor(79, 70, 229);
  doc.setFontSize(10);
  doc.text('CERTIFICATE OF PLACEMENT READINESS', width / 2, 55, { align: 'center' });
  doc.setTextColor(15, 23, 42);
  doc.setFont('times', 'bold');
  doc.setFontSize(27);
  doc.text('TalentEdge 40-Day Placement Accelerator', width / 2, 70, { align: 'center', maxWidth: 250 });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(100, 116, 139);
  doc.text('This certificate is awarded to', width / 2, 88, { align: 'center' });

  doc.setTextColor(30, 41, 59);
  doc.setFont('times', 'bold');
  doc.setFontSize(25);
  doc.text(student.name || 'Student', width / 2, 103, { align: 'center', maxWidth: 245 });
  doc.setDrawColor(99, 102, 241);
  doc.setLineWidth(0.7);
  doc.line(82, 108, 215, 108);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  doc.text(`${student.college || 'College'}  ·  Roll No: ${student.rollNo || '—'}`, width / 2, 118, { align: 'center', maxWidth: 245 });
  doc.text('for meeting the minimum placement readiness qualification score of 70%.', width / 2, 134, { align: 'center' });
  doc.setFont('helvetica', 'bold');
  doc.setTextColor(79, 70, 229);
  doc.setFontSize(15);
  doc.text(`Placement readiness score: ${Math.round(score)}%`, width / 2, 145, { align: 'center' });

  doc.setDrawColor(148, 163, 184);
  doc.setLineWidth(0.35);
  doc.line(45, 174, 112, 174);
  doc.line(185, 174, 252, 174);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(71, 85, 105);
  doc.text('TALENTEDGE TRAINING PROGRAM', 78.5, 180, { align: 'center' });
  doc.text('COLLEGE PLACEMENT CELL', 218.5, 180, { align: 'center' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(`Issued ${new Date().toLocaleDateString('en-IN')}`, width / 2, 193, { align: 'center' });

  const safeName = (student.name || 'student').trim().replace(/[^a-z0-9]+/gi, '-').replace(/^-|-$/g, '').toLowerCase() || 'student';
  doc.save(`talentedge-placement-certificate-${safeName}.pdf`);
}

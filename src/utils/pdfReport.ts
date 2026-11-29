import { jsPDF } from 'jspdf';
import { AnalysisResult } from '../types';

export function downloadAnalysisPdf(result: AnalysisResult): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 48;

  const ensureSpace = (needed: number) => {
    if (y + needed > 740) {
      doc.addPage();
      y = 48;
    }
  };

  // Header Banner
  doc.setFillColor(10, 17, 36);
  doc.rect(0, 0, pageWidth, 88, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('VoiceShield AI — Voice Risk & Verification Report', margin, 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(148, 163, 184);
  doc.text('Trust the Voice, But Verify the Identity.', margin, 56);
  doc.text(`Generated: ${new Date(result.analyzedAt).toLocaleString()}`, margin, 71);

  y = 112;

  // Risk Banner
  const riskColor: [number, number, number] =
    result.riskCategory === 'High'
      ? [220, 38, 38]
      : result.riskCategory === 'Medium'
      ? [217, 119, 6]
      : [22, 163, 74];

  doc.setFillColor(241, 245, 249);
  doc.roundedRect(margin, y, contentWidth, 58, 6, 6, 'F');
  doc.setTextColor(riskColor[0], riskColor[1], riskColor[2]);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.text(`Risk Category: ${result.riskCategory} Risk`, margin + 14, y + 23);

  doc.setTextColor(51, 65, 85);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`${result.confidenceLabel}  |  Mode: ${result.analysisMode === 'ai' ? 'Live Gemini AI Analysis' : 'Demo Analysis Mode'}`, margin + 14, y + 42);
  y += 78;

  // Audio Information
  const addSectionTitle = (title: string) => {
    ensureSpace(36);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(15, 23, 42);
    doc.text(title, margin, y);
    y += 6;
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 16;
  };

  const addParagraph = (text: string, size = 10, color: [number, number, number] = [51, 65, 85]) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(color[0], color[1], color[2]);
    const lines = doc.splitTextToSize(text, contentWidth);
    ensureSpace(lines.length * (size + 4) + 8);
    doc.text(lines, margin, y);
    y += lines.length * (size + 4) + 6;
  };

  addSectionTitle('1. Uploaded Audio & Acoustic Telemetry');
  addParagraph(
    `File: ${result.fileName}   |   Duration: ${result.acousticMetrics.durationSec.toFixed(2)}s   |   Sample Rate: ${result.acousticMetrics.sampleRate} Hz   |   Format: ${result.mimeType}`
  );
  addParagraph(
    `Dynamic Range: ${result.acousticMetrics.dynamicRangeDb.toFixed(1)} dB   |   Silence Ratio: ${(result.acousticMetrics.silenceRatio * 100).toFixed(0)}%   |   Pause Regularity: ${(result.acousticMetrics.pauseRegularity * 100).toFixed(0)}%   |   Engine: ${result.modelUsed}`
  );

  addSectionTitle('2. Plain-English Explanation');
  addParagraph(result.simpleExplanation);

  if (result.transcript) {
    addSectionTitle('3. Transcript / Content Summary');
    addParagraph(result.transcript);
  }

  addSectionTitle('4. Detected Audio Characteristics');
  result.detectedCharacteristics.forEach((item) => {
    addParagraph(`• ${item}`);
  });

  addSectionTitle('5. Potential Warning Signs');
  result.warningSigns.forEach((item) => {
    addParagraph(`• ${item}`);
  });

  addSectionTitle('6. Important Accuracy Limitations');
  addParagraph(result.limitationsNote);

  addSectionTitle('7. Recommended Independent Verification Actions');
  result.recommendedActions.forEach((item, idx) => {
    addParagraph(`${idx + 1}. ${item}`);
  });

  ensureSpace(40);
  doc.setFont('helvetica', 'italic');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(
    'Disclaimer: Voice analysis is probabilistic and must never serve as the sole basis for financial or emergency decisions.',
    margin,
    760
  );

  const safeSlug = result.fileName.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 40);
  doc.save(`VoiceShield_Report_${safeSlug}.pdf`);
}

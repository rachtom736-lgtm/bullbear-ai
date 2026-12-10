import { jsPDF } from 'jspdf';
import type { DebateResult, StockOverviewData } from '../types/finance.ts';
import {
  formatCurrencyCompact,
  formatDateTime,
  formatPercent,
  formatPrice,
  formatRatio,
} from './formatters.ts';

export function downloadDebatePdfReport(
  stock: StockOverviewData,
  debate: DebateResult
): void {
  const doc = new jsPDF({ unit: 'pt', format: 'letter' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const maxWidth = pageWidth - margin * 2;
  let y = 52;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 48) {
      doc.addPage();
      y = 52;
    }
  };

  const addHeading = (text: string, size = 13, color: [number, number, number] = [15, 23, 42]) => {
    ensureSpace(size + 16);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    doc.text(text, margin, y);
    y += size + 8;
  };

  const addSubheading = (text: string, color: [number, number, number] = [30, 41, 59]) => {
    ensureSpace(24);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth);
    doc.text(lines, margin, y);
    y += lines.length * 14 + 3;
  };

  const addParagraph = (
    text: string,
    size = 9.5,
    color: [number, number, number] = [51, 65, 85]
  ) => {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(size);
    doc.setTextColor(...color);
    const lines = doc.splitTextToSize(text, maxWidth);
    for (const line of lines) {
      ensureSpace(14);
      doc.text(line, margin, y);
      y += 13.5;
    }
    y += 5;
  };

  const addDivider = () => {
    ensureSpace(14);
    doc.setDrawColor(203, 213, 225);
    doc.line(margin, y, pageWidth - margin, y);
    y += 14;
  };

  // Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  doc.text(`BullBearAI Investment Debate Report — ${stock.ticker}`, margin, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(71, 85, 105);
  doc.text(
    `${stock.companyName} | Sector: ${stock.sector || 'Unavailable'} | Generated: ${formatDateTime(
      debate.generatedAt
    )}`,
    margin,
    y
  );
  y += 14;
  doc.text(stock.dataDelayNotice, margin, y);
  y += 16;
  addDivider();

  // Key Financial Snapshot
  addHeading('1. Financial Overview');
  const metricsLines = [
    `Latest Stock Price: ${formatPrice(stock.latestPrice, stock.currency)} (${formatPercent(
      stock.priceChangePercent,
      true
    )})`,
    `Market Cap: ${formatCurrencyCompact(stock.metrics.marketCap)}   |   P/E Ratio (TTM): ${formatRatio(
      stock.metrics.peRatio
    )}   |   Diluted EPS (TTM): ${formatPrice(stock.metrics.epsDilutedTTM)}`,
    `Revenue (TTM): ${formatCurrencyCompact(
      stock.metrics.revenueTTM
    )}   |   Net Income (TTM): ${formatCurrencyCompact(
      stock.metrics.netIncomeTTM
    )}   |   Profit Margin: ${formatPercent(stock.metrics.profitMargin)}`,
    `Revenue Growth (YoY): ${formatPercent(
      stock.metrics.revenueGrowthYoY,
      true
    )}   |   Debt-to-Equity: ${formatRatio(
      stock.metrics.debtToEquity
    )}   |   Cash & Equivalents: ${formatCurrencyCompact(stock.metrics.cashAndEquivalents)}`,
  ];
  for (const line of metricsLines) {
    addParagraph(line);
  }
  addDivider();

  // Judge Verdict Summary
  addHeading('2. AI Judge Final Verdict', 13, [180, 83, 9]);
  addSubheading(
    `Winning Side: ${debate.verdict.winningSide} Agent  |  Confidence Score: ${debate.verdict.confidenceScore} / 100`
  );
  addParagraph(`Overall Outlook: ${debate.verdict.overallOutlook}`);
  addParagraph(`Strongest Bull Argument: ${debate.verdict.strongestBullArgument}`);
  addParagraph(`Strongest Bear Argument: ${debate.verdict.strongestBearArgument}`);
  addParagraph(`Final Investment Reasoning: ${debate.verdict.finalReasoning}`);
  addSubheading('Key Financial Risks:');
  debate.verdict.keyFinancialRisks.forEach((r) => addParagraph(`• ${r}`));
  addSubheading('Growth Opportunities:');
  debate.verdict.growthOpportunities.forEach((g) => addParagraph(`• ${g}`));
  addDivider();

  // Bull Agent Dossier
  addHeading('3. Bull Agent Analysis', 13, [5, 150, 105]);
  addParagraph(`Investment Thesis: ${debate.bull.investmentThesis}`);
  debate.bull.arguments.forEach((arg, i) => {
    addSubheading(`${i + 1}. ${arg.title}`, [6, 95, 70]);
    addParagraph(
      `${arg.analysis} [Supporting Figure: ${arg.supportingFigure} | Source: ${arg.secCitation}]`
    );
  });
  addDivider();

  // Bear Agent Dossier
  addHeading('4. Bear Agent Analysis', 13, [220, 38, 38]);
  addParagraph(`Bearish Thesis: ${debate.bear.bearishThesis}`);
  debate.bear.arguments.forEach((arg, i) => {
    addSubheading(`${i + 1}. ${arg.title}`, [153, 27, 27]);
    addParagraph(
      `${arg.analysis} [Supporting Figure: ${arg.supportingFigure} | Source: ${arg.secCitation}]`
    );
  });
  addDivider();

  // Debate Transcript
  addHeading('5. Two-Round Debate Transcript');
  debate.debateTranscript.forEach((turn) => {
    const color: [number, number, number] =
      turn.speaker === 'Bull' ? [5, 150, 105] : [220, 38, 38];
    addSubheading(
      `Round ${turn.round} · ${turn.stageLabel} — ${turn.speaker} Agent: ${turn.headline}`,
      color
    );
    addParagraph(turn.content);
    turn.keyPoints.forEach((kp) => addParagraph(`  - ${kp}`, 9));
  });
  addDivider();

  // SEC Filings Used & Disclaimer
  addHeading('6. SEC Filings & Investment Disclaimer');
  debate.filingsUsed.forEach((f) => {
    addParagraph(`• Form ${f.form} (Filed ${f.filingDate}): ${f.url}`, 8.5);
  });
  addParagraph(`DISCLAIMER: ${debate.verdict.disclaimer}`, 8.5, [100, 116, 139]);

  const dateSlug = new Date().toISOString().slice(0, 10);
  doc.save(`BullBearAI_${stock.ticker}_Report_${dateSlug}.pdf`);
}

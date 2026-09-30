import type { Platform, ReelData } from "../api/types";
import { calculateMetrics, getEngagementRate } from "./analytics";

function fmtNum(n: number | null): string {
  if (n === null || n === undefined) return "—";
  return n.toLocaleString("pt-BR");
}

const PLATFORM_LABELS: Record<Platform, string> = {
  instagram: "Instagram Reels Intelligence",
  tiktok: "TikTok Video Intelligence",
};

export async function exportPdf(
  reels: ReelData[],
  username: string,
  platform: Platform
): Promise<void> {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF();
  const metrics = calculateMetrics(reels);
  const pageWidth = doc.internal.pageSize.getWidth();
  const platformLabel = PLATFORM_LABELS[platform];

  // Header
  doc.setFontSize(22);
  doc.setFont("helvetica", "bold");
  doc.text(`VIEWX`, 14, 20);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  doc.text(platformLabel, 14, 26);

  doc.setFontSize(14);
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.text(`@${username}`, 14, 38);
  doc.setFontSize(9);
  doc.setFont("helvetica", "normal");
  doc.setTextColor(120);
  doc.text(`Gerado em ${new Date().toLocaleDateString("pt-BR")} | ${reels.length} ${platform === "tiktok" ? "videos" : "reels"} analisados`, 14, 44);

  // Seção 1: Métricas Resumo
  doc.setFontSize(12);
  doc.setTextColor(0);
  doc.setFont("helvetica", "bold");
  doc.text("Resumo de Metricas", 14, 56);

  autoTable(doc, {
    startY: 60,
    head: [["Metrica", "Valor"]],
    body: [
      ["Total Views", fmtNum(metrics.totalViews)],
      ["Total Likes", fmtNum(metrics.totalLikes)],
      ["Total Comentarios", fmtNum(metrics.totalComments)],
      ["Media Views", fmtNum(Math.round(metrics.avgViews))],
      ["Media Likes", fmtNum(Math.round(metrics.avgLikes))],
      ["Media Comentarios", fmtNum(Math.round(metrics.avgComments))],
      ["Engagement Rate Medio", `${metrics.avgEngagementRate.toFixed(2)}%`],
      ["Frequencia de Posts", `a cada ${metrics.postFrequencyDays.toFixed(1)} dias`],
    ],
    theme: "striped",
    headStyles: { fillColor: [255, 107, 74] },
    styles: { fontSize: 9 },
    margin: { left: 14, right: 14 },
  });

  const tableY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;
  doc.setFontSize(12);
  doc.setFont("helvetica", "bold");
  doc.text("Detalhes", 14, tableY);

  const reelRows = reels.map((r, i) => [
    String(i + 1),
    r.published_at
      ? new Date(r.published_at).toLocaleDateString("pt-BR")
      : "-",
    fmtNum(r.views),
    fmtNum(r.likes),
    fmtNum(r.comments),
    `${getEngagementRate(r).toFixed(2)}%`,
    r.url,
  ]);

  autoTable(doc, {
    startY: tableY + 4,
    head: [["#", "Data", "Views", "Likes", "Comentarios", "Eng. %", "Link"]],
    body: reelRows,
    theme: "striped",
    headStyles: { fillColor: [255, 107, 74] },
    styles: { fontSize: 7, cellPadding: 2 },
    columnStyles: {
      0: { cellWidth: 8 },
      6: { cellWidth: 50, textColor: [255, 107, 74] },
    },
    margin: { left: 14, right: 14 },
    didDrawCell: (data: { section: string; column: { index: number }; row: { index: number }; cell: { x: number; y: number; width: number; height: number } }) => {
      if (data.section === "body" && data.column.index === 6) {
        const i = data.row.index;
        if (i >= 0 && i < reels.length) {
          doc.link(data.cell.x, data.cell.y, data.cell.width, data.cell.height, {
            url: reels[i].url,
          });
        }
      }
    },
  });

  if (metrics.topHashtags.length > 0) {
    const hashY = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 12;

    if (hashY > doc.internal.pageSize.getHeight() - 40) {
      doc.addPage();
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Top Hashtags", 14, 20);

      autoTable(doc, {
        startY: 24,
        head: [["Hashtag", "Ocorrencias"]],
        body: metrics.topHashtags.map(([tag, count]) => [tag, String(count)]),
        theme: "striped",
        headStyles: { fillColor: [255, 107, 74] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });
    } else {
      doc.setFontSize(12);
      doc.setFont("helvetica", "bold");
      doc.text("Top Hashtags", 14, hashY);

      autoTable(doc, {
        startY: hashY + 4,
        head: [["Hashtag", "Ocorrencias"]],
        body: metrics.topHashtags.map(([tag, count]) => [tag, String(count)]),
        theme: "striped",
        headStyles: { fillColor: [255, 107, 74] },
        styles: { fontSize: 9 },
        margin: { left: 14, right: 14 },
      });
    }
  }

  const pageCount = doc.getNumberOfPages();
  for (let i = 1; i <= pageCount; i++) {
    doc.setPage(i);
    doc.setFontSize(8);
    doc.setTextColor(150);
    doc.text(
      `VIEWX - ${platformLabel} | Pagina ${i} de ${pageCount}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 8,
      { align: "center" }
    );
  }

  doc.save(`viewx_${platform}_${username}_relatorio.pdf`);
}

// 성과 리포트 컴포넌트 페이지: 꺾은선 그래프 (Chart.js). 설정은 실제 화면과 같게
const pct = (v) => (v == null ? '-' : `${v.toFixed(2)}%`)
const ticks = { color: '#666E7B', font: { size: 12 } }

/* 선 아래 하늘색 */
const skyFill = ({ chart: { ctx, chartArea } }) => {
  if (!chartArea) return 'transparent'
  const fill = ctx.createLinearGradient(0, chartArea.top, 0, chartArea.bottom)
  fill.addColorStop(0, 'rgba(79, 147, 242, .22)')
  fill.addColorStop(1, 'rgba(79, 147, 242, 0)')
  return fill
}

/* 마우스를 올린 날짜에 세로 선 */
const hoverLine = {
  id: 'hoverLine',
  afterDatasetsDraw({ ctx, chartArea, tooltip }) {
    const point = tooltip.getActiveElements()[0]
    if (!point) return
    ctx.save()
    ctx.strokeStyle = '#BCD6FA'
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.moveTo(point.element.x, chartArea.top)
    ctx.lineTo(point.element.x, chartArea.bottom)
    ctx.stroke()
    ctx.restore()
  },
}

for (const canvas of $$('[data-chart]')) {
  const { days, lines } = JSON.parse(canvas.dataset.chart)
  new Chart(canvas, {
    type: 'line',
    data: {
      labels: days,
      datasets: lines.map(({ color, ...line }) => ({
        borderColor: color, backgroundColor: line.fill ? skyFill : color, borderWidth: 2, tension: 0.3, spanGaps: true,
        pointRadius: 0, pointHoverRadius: 4, pointBackgroundColor: color, pointBorderColor: '#FFFFFF', pointBorderWidth: 2,
        ...line,
      })),
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 400 },
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          itemSort: (a, b) => b.raw - a.raw,
          callbacks: {
            label: ({ dataset, raw }) => ` ${dataset.label}  ${pct(raw)}`,
            labelColor: ({ dataset }) => ({ borderColor: dataset.borderColor, backgroundColor: dataset.borderColor }),
          },
        },
      },
      scales: {
        x: { grid: { display: false }, border: { color: '#E6EBF2' }, ticks: { ...ticks, maxRotation: 0, maxTicksLimit: 15 } },
        y: { grid: { color: '#EEF2F8' }, border: { display: false }, ticks: { ...ticks, callback: pct } },
      },
    },
    plugins: [hoverLine],
  })
}

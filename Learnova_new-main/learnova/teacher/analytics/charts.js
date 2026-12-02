import { esc } from '../../assets/js/learning.js';
import { fmtScore } from '../../assets/js/data.js';

const COLORS = ['#2d6a4a','#4a7fb0','#c9822b','#ab5376','#617333','#7555a3','#26828b','#b65a39'];
const seriesColor = i => i < COLORS.length ? COLORS[i] : `hsl(${(i*137.508)%360} 48% 38%)`;
const valueText = (value,unit='') => value == null ? 'Chưa có dữ liệu' : `${fmtScore(value)}${unit === '%' ? '%' : unit ? ` ${unit}` : ''}`;
const empty = message => `<div class="an-chart-empty"><span aria-hidden="true">◌</span><p>${message}</p></div>`;
const svgStart = (chart,width,height) => `<svg class="an-plot" viewBox="0 0 ${width} ${height}" role="img" aria-label="${esc(chart.title)}"><title>${esc(chart.title)}</title>`;
function dataTable(headers,rows) {
  return `<details class="an-chart-data"><summary>Xem bảng dữ liệu</summary><div class="table-wrap"><table class="table"><thead><tr>${headers.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map(row => `<tr>${row.map(cell => `<td>${esc(cell)}</td>`).join('')}</tr>`).join('')}</tbody></table></div></details>`;
}

function lineChart(chart) {
  const {labels,series} = chart, W=640,H=300,L=48,R=32,T=34,B=44;
  const n=labels.length, x=i=>L+(n === 1 ? (W-L-R)/2 : i*(W-L-R)/(n-1)), y=v=>T+(10-v)/10*(H-T-B);
  const data = dataTable(['Học sinh / phạm vi',...labels.map(p => p.fullLabel || p.label)],series.map(s => [s.label,...s.values.map(v => valueText(v))]));
  if (!series.some(s => s.values.filter(v => v != null).length >= 2)) return empty('Chưa đủ dữ liệu để đánh giá xu hướng (cần ít nhất 2 bài đã chấm).')+data;
  let svg=svgStart(chart,W,H);
  [0,2,4,6,8,10].forEach(v => {svg+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#e6dfcc" stroke-dasharray="3 5"/><text x="${L-10}" y="${y(v)+4}" text-anchor="end">${v}</text>`;});
  labels.forEach((label,i) => {if (i % Math.max(1,Math.ceil(n/7)) === 0 || i === n-1) svg+=`<text x="${x(i)}" y="${H-12}" text-anchor="middle"><title>${esc(label.fullLabel || label.label)}</title>${esc(label.label)}</text>`;});
  series.forEach((s,i) => {
    const color=seriesColor(i); let segment=[];
    const flush=()=>{if (segment.length>1) svg+=`<polyline fill="none" stroke="${color}" stroke-width="${series.length > 8 ? 2 : 3.2}" opacity="${series.length > 8 ? '.65' : '1'}" stroke-linecap="round" stroke-linejoin="round" points="${segment.join(' ')}"/>`;segment=[];};
    s.values.forEach((v,j) => {if(v == null) flush();else segment.push(`${x(j)},${y(v)}`);});flush();
    s.values.forEach((v,j) => {
      if(v == null) return;
      svg+=`<circle cx="${x(j)}" cy="${y(v)}" r="${series.length > 8 ? 4.5 : 6}" fill="${color}" stroke="#fcf9f2" stroke-width="1.5"><title>${esc(s.label)} · ${esc(labels[j].fullLabel || labels[j].label)}: ${valueText(v,'điểm')}</title></circle>`;
      if(series.length <= 2 && n <= 12) {
        const labelY = v > 9 ? y(v)+24 : i === 1 && v > 1 ? y(v)+26 : y(v)-14;
        const anchor = j === 0 ? "start" : j === n-1 ? "end" : "middle";
        svg+=`<text class="an-point-label" x="${x(j) + (j === 0 ? 8 : j === n-1 ? -8 : 0)}" y="${labelY}" text-anchor="${anchor}" style="fill:${color}">${esc(fmtScore(v))}</text>`;
      }
    });
  });
  const legend=`<div class="an-chart-legend">${series.map((s,i)=>`<span><i style="background:${seriesColor(i)}"></i>${esc(s.label)}</span>`).join('')}</div>`;
  return `<div class="an-chart-viewport">${svg}</svg></div>${legend}${data}`;
}

function barChart(chart) {
  const points=chart.points;
  if (!points.some(p=>p.value != null) || (!chart.max && !points.some(p=>p.value > 0))) return empty('Chưa có dữ liệu trong phạm vi đã chọn.');
  const W=640,H=300,L=48,R=24,T=38,B=48,n=points.length;
  const max=chart.max || Math.max(1,...points.map(p=>p.value || 0)), scale=chart.max ? max : Math.ceil(max/4)*4;
  const width=(W-L-R)/n, y=v=>T+(1-v/scale)*(H-T-B);
  let svg=svgStart(chart,W,H);
  [0,.25,.5,.75,1].forEach(t=>{const v=scale*t;svg+=`<line x1="${L}" x2="${W-R}" y1="${y(v)}" y2="${y(v)}" stroke="#e6dfcc" stroke-dasharray="3 5"/><text x="${L-8}" y="${y(v)+4}" text-anchor="end">${Number.isInteger(v) ? v : v.toFixed(1)}</text>`;});
  points.forEach((p,i)=>{
    const x=L+width*i+width*.22, barWidth=width*.56;
    if(p.value != null) svg+=`<rect x="${x}" y="${y(p.value)}" width="${barWidth}" height="${(H-T-B)*p.value/scale}" rx="4" fill="${chart.colors?.[i] || COLORS[i%COLORS.length]}"><title>${esc(p.fullLabel || p.label)}: ${valueText(p.value,chart.unit)}</title></rect><text class="an-value-label" x="${x+barWidth/2}" y="${y(p.value)-12}" text-anchor="middle">${Number.isInteger(p.value) ? p.value : p.value.toFixed(1)}</text>`;
    svg+=`<text x="${x+barWidth/2}" y="${H-16}" text-anchor="middle"><title>${esc(p.fullLabel || p.label)}</title>${esc(p.label.length>15 ? p.label.slice(0,13)+'…' : p.label)}</text>`;
  });
  return `<div class="an-chart-viewport">${svg}</svg></div>`+dataTable(['Nội dung',chart.unit || 'Giá trị'],points.map(p=>[p.fullLabel || p.label,valueText(p.value,chart.unit)]));
}

function donutChart(chart) {
  const total=chart.points.reduce((s,p)=>s+p.value,0);
  if(!total) return empty('Chưa có lượt giao bài trong phạm vi đã chọn.');
  const colors=['#2d6a4a','#c7bfae','#c9822b'], radius=74,circumference=2*Math.PI*radius;
  let offset=0,svg=svgStart(chart,340,250);
  chart.points.forEach((p,i)=>{
    const share=p.value/total;
    if(p.value) svg+=`<circle cx="170" cy="120" r="${radius}" fill="none" stroke="${colors[i]}" stroke-width="32" stroke-dasharray="${share*circumference} ${circumference}" stroke-dashoffset="${-offset*circumference}" transform="rotate(-90 170 120)"><title>${esc(p.label)}: ${p.value} lượt · ${Math.round(share*100)}%</title></circle>`;
    offset+=share;
  });
  svg+=`<text x="170" y="119" class="an-donut-total" text-anchor="middle">${Math.round(chart.points[0].value/total*100)}%</text><text x="170" y="141" text-anchor="middle">đã hoàn thành</text></svg>`;
  return `<div class="an-donut"><div class="an-chart-viewport">${svg}</div><ul>${chart.points.map((p,i)=>`<li><span><i style="background:${colors[i]}"></i>${esc(p.label)}</span><b>${p.value} <small>· ${Math.round(p.value/total*100)}%</small></b></li>`).join('')}</ul></div>`+dataTable(['Trạng thái','Số lượt','Tỷ lệ'],chart.points.map(p=>[p.label,p.value,`${Math.round(p.value/total*100)}%`]));
}

function horizontalChart(chart) {
  if(!chart.points.length) return empty('Chưa đủ dữ liệu để phân tích trong phạm vi đã chọn.');
  const chunks=[];
  for(let offset=0;offset<chart.points.length;offset+=12) {
    const points=chart.points.slice(offset,offset+12),W=640,H=points.length*42+36,L=230,R=80;
    const max=chart.max || 10; let svg=svgStart(chart,W,H);
    points.forEach((p,i)=>{
      const y=12+i*42, label=p.label.length>18 ? p.label.slice(0,16)+'…' : p.label;
      svg+=`<text x="${L-12}" y="${y+15}" text-anchor="end"><title>${esc(p.fullLabel || p.label)}</title>${esc(label)}</text><rect x="${L}" y="${y}" width="${W-L-R}" height="22" rx="5" fill="#ede7d9"/>`;
      const width=(W-L-R)*p.value/max;
      svg+=`<rect x="${L}" y="${y}" width="${width}" height="22" rx="5" fill="#2d6a4a"><title>${esc(p.fullLabel || p.label)}: ${valueText(p.value,chart.unit)}</title></rect>`;
      if(chart.type==='stacked') svg+=`<rect x="${L+width}" y="${y}" width="${W-L-R-width}" height="22" fill="#d9ae6b"><title>Sai: ${100-p.value}% · ${p.wrong}/${p.count} lượt</title></rect>`;
      svg+=`<text x="${W-R+10}" y="${y+15}">${p.value.toFixed(1)}${chart.unit==='%' ? '%' : ''}</text>`;
    });
    chunks.push(`<div class="an-chart-chunk">${svg}</svg></div>`);
  }
  const legend=chart.type==='stacked' ? '<div class="an-chart-legend"><span><i style="background:#2d6a4a"></i>Đúng</span><span><i style="background:#d9ae6b"></i>Sai</span></div>' : '';
  return `<div class="an-chart-viewport an-chart-scroll">${chunks.join('')}</div>${legend}`+dataTable(['Nội dung',chart.type==='stacked' ? 'Tỷ lệ đúng' : chart.unit || 'Điểm'],chart.points.map(p=>[p.fullLabel || p.label,valueText(p.value,chart.unit)]));
}

export function renderChart(chart) {
  if(chart.type==='line') return lineChart(chart);
  if(chart.type==='donut') return donutChart(chart);
  if(chart.type==='horizontal' || chart.type==='stacked') return horizontalChart(chart);
  return barChart(chart);
}
export function chartCard(chart,index=0) {
  return `<article class="card an-chart-card" data-chart="${index+1}" data-chart-type="${chart.type}"><div class="an-card-head"><div><span class="an-eyebrow">BIỂU ĐỒ ${String(index+1).padStart(2,'0')}</span><h2 class="card-title">${esc(chart.title)}</h2></div><span class="an-chart-unit">${chart.unit || 'Lượt giao'}</span></div><div data-chart-output>${renderChart(chart)}</div>${chart.note ? `<p class="an-chart-note">${esc(chart.note)}</p>` : ''}</article>`;
}
export function initCharts(root,getDashboard) {
  return () => {
    const dashboard=getDashboard();
    root.querySelector('#an-charts').innerHTML=dashboard.charts.map(chartCard).join('');
    root.querySelector('#an-charts').dataset.mode=dashboard.mode;
  };
}

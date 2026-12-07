import { CLASSES, STUDENTS, SUBJECTS, DEMO_NOW, query, summarize, levelOf, isWatch,
  periodFrom, toDate, toISO, endOfDay, fmtScore, pct, fmtDate } from '../../assets/js/data.js';
import { getAttentionCriteria } from '../../assets/js/prefs.js';
import { getSubmissionDetail } from '../../assets/js/results-data.js';
import { buckets } from '../../assets/js/learning.js';
import { topicOf } from './topics.js';

const mean = rows => {
  const scored = rows.filter(r => r.graded && Number.isFinite(r.score));
  return scored.length ? scored.reduce((t,r) => t+r.score,0)/scored.length : null;
};
export const className = id => CLASSES.find(c => c.id === id)?.name || id;
export const completionOf = rows => {
  const completed = rows.filter(r => r.submitted).length;
  const overdue = rows.filter(r => !r.submitted && endOfDay(r.a.due) < DEMO_NOW).length;
  return {total:rows.length, completed, overdue, untouched:rows.length-completed-overdue,
    rate:rows.length ? completed/rows.length : null};
};
export function timingOf(rows) {
  const out = {early:0, ontime:0, late:0, unknown:0};
  for (const r of rows.filter(r => r.submitted)) {
    if (!Number.isFinite(r.at)) out.unknown++;
    else if (r.at > endOfDay(r.a.due).getTime()) out.late++;
    else if (r.at < toDate(r.a.due).getTime()) out.early++;
    else out.ontime++;
  }
  const total = out.early+out.ontime+out.late+out.unknown;
  return {...out, total, rate:total ? (out.early+out.ontime)/total : null};
}
function progressOf(current, previous) {
  const now = mean(current), before = mean(previous);
  return now == null || before == null ? null : now-before;
}
const progressText = value => value == null ? 'Chưa đủ dữ liệu' : `${value > 0 ? '+' : value < 0 ? '−' : ''}${fmtScore(Math.abs(value))} điểm`;

export function answerStats(rows) {
  const questions = new Map(), topics = new Map();
  for (const r of rows.filter(r => r.submitted && r.graded)) {
    const detail = getSubmissionDetail(r);
    for (const item of detail.items) {
      const q = item.question;
      if (typeof item.correct === 'boolean') {
        const key = `${r.assignmentId}:${q.id}`;
        if (!questions.has(key)) questions.set(key, {id:key,label:`Câu ${q.no}`,fullLabel:`${r.a.title} · Câu ${q.no}: ${q.q}`,correct:0,wrong:0});
        const entry = questions.get(key); entry[item.correct ? 'correct' : 'wrong']++;
      }
      if (Number.isFinite(item.score) && q.points > 0) {
        const topic = topicOf(r.a.subject,q);
        if (!topics.has(topic.id)) topics.set(topic.id,{label:topic.name,earned:0,max:0,count:0});
        const entry = topics.get(topic.id); entry.earned += item.score; entry.max += q.points; entry.count++;
      }
    }
  }
  return {
    questions:[...questions.values()].map((q,i) => ({...q,label:`C${i+1}`,value:q.correct/(q.correct+q.wrong)*100,count:q.correct+q.wrong})),
    topics:[...topics.values()].map(t => ({...t,value:t.earned/t.max*100})).sort((a,b) => a.value-b.value),
  };
}

// Tất cả KPI, biểu đồ và bản in dùng cùng một ảnh chụp dữ liệu từ bộ lọc chung.
export function computeDashboard(filters) {
  const {classId='', studentId='', subject='', kind='', period='30'} = filters;
  const from = periodFrom(period), today = toISO(DEMO_NOW);
  const duration = Math.round((toDate(today)-toDate(from))/86400000)+1;
  const beforeEnd = new Date(toDate(from)); beforeEnd.setDate(beforeEnd.getDate()-1);
  const beforeStart = new Date(toDate(from)); beforeStart.setDate(beforeStart.getDate()-duration);
  const previousFrom = toISO(beforeStart), previousTo = toISO(beforeEnd);
  const baseRows = query({classId, subject, kind}).filter(r => r.a.status !== 'Bản nháp' && r.a.created <= today);
  const classRows = baseRows.filter(r => r.a.due >= from);
  const rows = classRows.filter(r => !studentId || r.studentId === studentId);
  const previous = baseRows.filter(r => (!studentId || r.studentId === studentId) && r.a.due >= previousFrom && r.a.due <= previousTo);
  const scope = STUDENTS.filter(s => (!classId || s.classId === classId) && (!studentId || s.id === studentId));
  const sums = scope.map(student => {
    const own = rows.filter(r => r.studentId === student.id), sum = summarize(own);
    const prev = previous.filter(r => r.studentId === student.id), progress = progressOf(own,prev);
    return {student,...sum,avg:mean(own),completion:completionOf(own),timing:timingOf(own),progress,level:levelOf(mean(own))};
  });
  const all = {...summarize(rows),avg:mean(rows)}, completion = completionOf(rows), timing = timingOf(rows);
  const progress = progressOf(rows,previous), criteria = getAttentionCriteria();
  const support = sums.filter(s => isWatch(s) || (s.progress != null && s.progress <= -1));
  const assignments = [...new Map(rows.map(r => [r.a.id,r.a])).values()].sort((a,b) => a.due.localeCompare(b.due) || a.id.localeCompare(b.id));
  const labels = assignments.map((a,i) => ({label:`B${i+1}`,fullLabel:`${a.title} · Hạn ${fmtDate(a.due)}`}));
  const values = source => assignments.map(a => mean(source.filter(r => r.assignmentId === a.id)));
  const mainSeries = {label:studentId ? scope[0]?.name || 'Học sinh' : 'Điểm trung bình lớp',values:values(rows)};
  const comparisonRows = studentId ? classRows.filter(r => r.s.classId === scope[0]?.classId) : classRows;
  const classSeries = {label:'Trung bình lớp',values:values(comparisonRows)};
  const perStudent = scope.map(s => ({label:s.name,values:values(rows.filter(r => r.studentId === s.id))})).filter(s => s.values.some(v => v != null));
  const bins = [{label:'Dưới 5',min:0,max:5},{label:'5 – dưới 6,5',min:5,max:6.5},{label:'6,5 – dưới 8',min:6.5,max:8},{label:'8 – dưới 9',min:8,max:9},{label:'9 – 10',min:9,max:10.01}];
  const distribution = bins.map(b => ({label:b.label,value:sums.filter(s => s.avg != null && s.avg >= b.min && s.avg < b.max).length}));
  const personalDistribution = bins.map(b => ({label:b.label,value:rows.filter(r => r.graded && r.score != null && r.score >= b.min && r.score < b.max).length}));
  const scoreChart = (title, series=[mainSeries]) => ({type:'line',title,labels,series,max:10,unit:'điểm',note:'Mỗi mốc là một bài, sắp theo hạn nộp. Chỉ tính bài đã chấm; thang điểm 0–10.'});
  const distributionChart = (personal=false) => ({type:'bar',title:kind === 'Bài kiểm tra' ? 'Phân bố điểm kiểm tra' : subject ? 'Phân bố điểm môn học' : 'Phân bố điểm số',points:personal ? personalDistribution : distribution,colors:['#c87561','#d8a555','#adc1a5','#65987e','#2d6a4a'],unit:personal ? 'bài' : 'học sinh',note:personal ? 'Đếm số bài đã chấm trong từng khoảng điểm.' : 'Mỗi học sinh được tính một lần, theo điểm trung bình trong phạm vi đã chọn.'});
  const completionChart = () => ({type:'donut',title:'Tỷ lệ hoàn thành bài',points:[{label:'Hoàn thành',value:completion.completed},{label:'Chưa làm',value:completion.untouched},{label:'Quá hạn',value:completion.overdue}],note:'Hoàn thành: đã nộp, gồm cả bài chờ chấm. Chưa làm: còn hạn. Quá hạn: hết hạn nhưng chưa nộp.'});
  let details;
  const analysis = () => details ||= answerStats(rows);
  const questionsChart = () => ({type:'stacked',title:'Phân tích đúng/sai theo câu hỏi',points:analysis().questions,unit:'%',max:100,note:'Đối chiếu đáp án trong Chi tiết kết quả của các lượt đã chấm. Tự luận không có đánh giá đúng/sai được bỏ qua.'});
  const topicsChart = () => ({type:'horizontal',title:'Phân tích kiến thức theo chủ đề',points:analysis().topics,unit:'%',max:100,note:'Tổng điểm đạt / tổng điểm tối đa của các câu đã chấm trong từng chủ đề.'});
  const byAssignment = (own=false, rate=false) => ({type:'bar',title:rate ? 'Tỷ lệ hoàn thành bài tập theo từng bài' : own ? 'Điểm theo từng bài' : 'So sánh kết quả các bài kiểm tra',points:assignments.map((a,i) => ({...labels[i],value:rate ? (completionOf(rows.filter(r => r.assignmentId === a.id)).rate ?? 0)*100 : mean(rows.filter(r => r.assignmentId === a.id))})),unit:rate ? '%' : 'điểm',max:rate ? 100 : 10});
  const trendTitle = kind ? `Xu hướng điểm ${kind.toLowerCase()}` : subject ? 'Xu hướng điểm môn học' : studentId ? 'Xu hướng điểm cá nhân' : 'Xu hướng điểm trung bình';
  const timeTrend = () => {
    const grain = period === '7' ? 'day' : duration <= 100 ? 'week' : 'month';
    const intervals = buckets(from,today,grain);
    const timeLabels = intervals.map(b => {
      const start = b.from < from ? from : b.from, end = b.to > today ? today : b.to, date = toDate(start);
      return {label:grain === 'month' ? b.label : `${date.getDate()}/${date.getMonth()+1}`,fullLabel:`${fmtDate(start)} – ${fmtDate(end)}`};
    });
    return {type:'line',title:'Xu hướng điểm trung bình',labels:timeLabels,series:[{label:subject ? `Điểm trung bình ${SUBJECTS.find(s => s.id === subject)?.name}` : 'Điểm trung bình lớp',values:intervals.map(b => mean(rows.filter(r => r.at != null && toISO(new Date(r.at)) >= from && toISO(new Date(r.at)) >= b.from && toISO(new Date(r.at)) <= b.to && r.at <= DEMO_NOW.getTime())))}],max:10,unit:'điểm',note:`Trục ngang: thời gian theo ${grain === 'day' ? 'ngày' : grain === 'week' ? 'tuần' : 'tháng'} trong khoảng đã lọc. Mỗi chấm là điểm trung bình các bài đã chấm có thời điểm nộp trong khoảng đó; trục dọc 0–10.`};
  };
  const subjectChart = () => ({type:'bar',title:'Điểm trung bình học sinh theo môn',points:SUBJECTS.filter(s => !subject || s.id === subject).map(s => ({label:s.name,value:mean(rows.filter(r => r.a.subject === s.id))})),max:10,unit:'điểm',note:'Trục ngang: các môn học. Trục dọc: điểm trung bình của lớp trong từng môn.'});
  const topicScoreChart = () => ({type:'bar',title:'Điểm trung bình học sinh theo chủ đề',points:analysis().topics.map((t,i) => ({label:`CĐ${i+1}`,fullLabel:t.label,value:t.value/10})),max:10,unit:'điểm',note:'Chủ đề lấy từ ngân hàng câu hỏi và bài làm chi tiết. Điểm chủ đề quy về thang 10: tổng điểm đạt / tổng điểm tối đa × 10.'});
  let charts;
  if (!studentId) {
    const third = subject && kind ? questionsChart() : kind ? byAssignment(false,kind === 'Bài tập') : subject ? {type:'horizontal',title:'Xếp hạng học sinh',points:sums.filter(s => s.avg != null).sort((a,b) => b.avg-a.avg).map(s => ({label:s.student.name,value:s.avg})),max:10,unit:'điểm'} : completionChart();
    const fourth = subject && kind ? scoreChart('Điểm học sinh theo thời gian',perStudent) : kind ? {...byAssignment(),title:'Điểm trung bình lớp theo các bài',note:'Các bài sắp xếp theo hạn nộp tăng dần; mỗi cột là điểm trung bình lớp của một bài.'} : subject ? topicScoreChart() : subjectChart();
    charts = [kind ? scoreChart(trendTitle) : timeTrend(),distributionChart(),third,fourth];
  } else if (subject && kind) {
    charts = [scoreChart(trendTitle),scoreChart('So sánh với trung bình lớp',[mainSeries,classSeries]),questionsChart(),topicsChart()];
  } else if (kind) {
    charts = [scoreChart(trendTitle),kind === 'Bài kiểm tra' ? distributionChart(true) : completionChart(),kind === 'Bài kiểm tra' ? questionsChart() : {type:'bar',title:'Thời gian nộp bài',points:[{label:'Nộp sớm',value:timing.early},{label:'Đúng ngày hạn',value:timing.ontime},{label:'Nộp muộn',value:timing.late},{label:'Chưa có thời gian',value:timing.unknown}],unit:'bài',note:'Nộp sớm: trước ngày hạn. Đúng ngày hạn: trong ngày hạn. Muộn: sau khi kết thúc ngày hạn.'},byAssignment(true)];
  } else {
    charts = [scoreChart(trendTitle),scoreChart('So sánh điểm với lớp',[mainSeries,classSeries]),subject ? byAssignment(true) : {type:'bar',title:'Kết quả theo môn học',points:SUBJECTS.map(s => ({label:s.name,value:mean(rows.filter(r => r.a.subject === s.id))})),max:10,unit:'điểm'},subject ? topicsChart() : completionChart()];
  }
  const averageNote = `${all.scoredCount} lượt đã chấm · thang 10 · trọng số bằng nhau`;
  const completionNote = `${completion.completed}/${completion.total} lượt giao · gồm cả bài còn mở`;
  const progressNote = `So với ${fmtDate(previousFrom)} – ${fmtDate(previousTo)}`;
  const avgCard = title => ({label:title,value:fmtScore(all.avg),note:averageNote});
  const rateCard = title => ({label:title,value:pct(completion.rate),note:completionNote});
  const progressCard = title => ({label:title,value:progressText(progress),note:progressNote});
  const countCard = {label:`Tổng số ${kind.toLowerCase() || 'bài'}`,value:assignments.length,note:subject ? `Đã giao · ${SUBJECTS.find(s => s.id === subject)?.name}` : 'Số bài đã giao trong phạm vi đã chọn'};
  let kpis;
  if (studentId && subject && kind) {
    const scored = rows.filter(r => r.graded && r.score != null);
    kpis = [countCard,avgCard('Điểm trung bình'),{label:'Điểm cao nhất',value:scored.length ? fmtScore(Math.max(...scored.map(r => r.score))) : '—',note:'Trong các bài đã chấm'},progressCard('Mức độ tiến bộ')];
  } else if (studentId && kind) {
    kpis = [countCard,rateCard('Tỷ lệ hoàn thành'),{label:'Tỷ lệ nộp đúng hạn',value:pct(timing.rate),note:`${timing.early+timing.ontime}/${timing.total} bài đã nộp · gồm nộp sớm${timing.unknown ? ` · ${timing.unknown} bài thiếu thời gian` : ''}`},avgCard(`Điểm trung bình ${kind.toLowerCase()}`)];
  } else if (studentId) {
    kpis = [avgCard(subject ? 'Điểm trung bình môn' : 'Điểm trung bình'),rateCard('Tỷ lệ hoàn thành bài'),{label:subject ? 'Tổng số bài đã làm' : 'Số bài đã hoàn thành',value:completion.completed,note:'Bài đã nộp, gồm cả bài chờ chấm'},progressCard(subject ? 'Mức độ tiến bộ môn học' : 'Mức độ tiến bộ')];
  } else if (kind) {
    const late = kind === 'Bài tập', count = late ? sums.filter(s => s.timing.late >= 2).length : sums.filter(s => s.avg != null && s.avg < criteria.avgBelow).length;
    kpis = [countCard,avgCard(subject ? 'Điểm trung bình' : `Điểm trung bình ${kind.toLowerCase()}`),rateCard(kind === 'Bài kiểm tra' ? 'Tỷ lệ tham gia kiểm tra' : 'Tỷ lệ hoàn thành bài'),{label:late ? 'Học sinh thường xuyên nộp muộn' : subject ? 'Học sinh cần hỗ trợ' : 'Học sinh chưa đạt',value:count,note:late ? 'Đã nộp sau hạn từ 2 bài trở lên' : `Điểm trung bình dưới ${criteria.avgBelow}`}];
  } else {
    const participants = subject ? new Set(rows.map(r => r.studentId)).size : scope.length;
    kpis = [{label:'Tổng số học sinh',value:participants,note:subject ? 'Học sinh được giao bài trong môn đã chọn' : 'Học sinh trong phạm vi đã chọn'},avgCard(subject ? 'Điểm trung bình' : 'Điểm trung bình lớp'),rateCard('Tỷ lệ hoàn thành bài'),{label:'Học sinh cần hỗ trợ',value:support.length,note:'Theo tiêu chí quan tâm hoặc giảm ít nhất 1 điểm so với kỳ trước'}];
  }
  const mode = `${studentId ? 'student' : 'class'}${subject ? '-subject' : ''}${kind ? '-kind' : ''}`;
  return {filters:{classId,studentId,subject,kind,period},mode,rows,scope,sums,all,completion,timing,progress,support,assignments,charts,kpis,previousFrom,previousTo};
}

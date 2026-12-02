(function () {
  const format = value => value.toLocaleString('vi-VN', {minimumFractionDigits:1, maximumFractionDigits:1});
  const subjectNames = ['Tiếng Anh', 'Toán', 'Tiếng Việt', 'Khoa học'];

  function dateBoundary(value, end = false) {
    if (!value) return end ? Infinity : -Infinity;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
    const [year, month, day] = value.split('-').map(Number);
    const date = new Date(year, month - 1, day);
    if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return NaN;
    if (end) date.setHours(23, 59, 59, 999);
    return date.getTime();
  }

  function topic(name, ok, n) {
    const enough = n >= 8, pct = n ? Math.round(ok / n * 100) : 0, good = pct >= 70;
    return {name, ok, n, count:enough ? `(${ok}/${n})` : `(${n} câu)`, pct:enough ? pct : 0, enough,
      label:!enough ? 'Chưa đủ dữ liệu' : pct >= 80 ? 'Làm tốt' : pct >= 70 ? 'Khá' : pct >= 60 ? 'Cần luyện tập thêm' : 'Cần cải thiện',
      fg:!enough ? '#55655B' : good ? '#235540' : '#8a6741', bar:!enough ? '#C9BF9F' : good ? '#2d6a4a' : '#b49a72'};
  }

  Learnova.analyticsData = function (filters = {}) {
    const selected = Object.fromEntries(['from', 'to', 'subject', 'topic'].map(key => [key, String(filters[key] || '')]));
    const from = dateBoundary(selected.from), to = dateBoundary(selected.to, true);
    const filterError = Number.isNaN(from) || Number.isNaN(to) ? 'Vui lòng nhập ngày hợp lệ.' : from > to ? 'Ngày kết thúc phải bằng hoặc sau ngày bắt đầu.' : '';
    const catalog = Learnova.assignmentStore.list();
    const results = new Map(Learnova.resultStore.list().map(row => [row.id, row]));
    const topics = [...new Set(catalog.filter(item => !selected.subject || item.subject === selected.subject).map(item => item.topic))].sort((a,b) => a.localeCompare(b, 'vi'));
    // Một bài chỉ tính một lần: dùng ngày nộp nếu đã nộp, hạn nộp nếu chưa nộp.
    const assignments = filterError ? [] : catalog.filter(item => {
      const at = results.get(item.id)?.submittedAt ?? item.dueAt;
      return (!selected.subject || item.subject === selected.subject) && (!selected.topic || item.topic === selected.topic) && at >= from && at <= to;
    });
    const rows = assignments.map(item => results.get(item.id)).filter(Boolean);
    const graded = rows.filter(row => row.graded && Number.isFinite(row.score));
    const total = assignments.length;
    const subjects = subjectNames.filter(name => !selected.subject || name === selected.subject).map(name => {
      const items = graded.filter(row => row.subject === name);
      const value = items.length ? Math.round(items.reduce((sum,row) => sum + row.score, 0) / items.length * 10) / 10 : null;
      return {name, count:items.length, value, hasData:value !== null, valueText:value === null ? 'Chưa đủ dữ liệu' : format(value), width:value === null ? '0%' : value * 10 + '%'};
    });

    const buckets = new Map();
    graded.forEach(row => {
      const date = new Date(row.submittedAt);
      date.setHours(0,0,0,0); date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
      const key = date.getTime();
      if (!buckets.has(key)) buckets.set(key, []);
      buckets.get(key).push(row.score);
    });
    const weeks = [...buckets].sort((a,b) => a[0] - b[0]).map(([date, values]) => {
      const start = new Date(date), end = new Date(date); end.setDate(end.getDate() + 6);
      const label = String(start.getDate()).padStart(2,'0') + '–' + String(end.getDate()).padStart(2,'0') + '/' + String(end.getMonth()+1).padStart(2,'0');
      const value = Math.round(values.reduce((a,b) => a+b, 0) / values.length * 10) / 10;
      return {label, value, valueText:format(value), count:values.length};
    });
    const axisMin = weeks.length ? Math.min(6, Math.floor(Math.min(...weeks.map(w => w.value)))) : 0;
    weeks.forEach((week,index) => {
      week.x = weeks.length === 1 ? 215 : 75 + 280 * index / (weeks.length - 1);
      week.y = 160 - (week.value - axisMin) / (10 - axisMin) * 140;
      week.labelX = week.x - 30; week.valueX = week.x - 11; week.valueY = week.y - 12;
    });
    const difference = weeks.length > 1 ? Math.round((weeks[weeks.length-1].value - weeks[0].value) * 10) / 10 : 0;
    const dates = graded.map(row => row.submittedAt);
    const period = dates.length ? new Date(Math.min(...dates)).toLocaleDateString('vi-VN') + ' – ' + new Date(Math.max(...dates)).toLocaleDateString('vi-VN') : 'Chưa có bài đã chấm';
    const dateLabel = value => value.split('-').reverse().join('/');
    const timeScope = selected.from || selected.to ? `${selected.from ? 'Từ ' + dateLabel(selected.from) : 'Từ đầu'}${selected.to ? ' đến ' + dateLabel(selected.to) : ' trở đi'}` : 'Toàn bộ thời gian';
    const scopeLabel = `${timeScope} · ${selected.subject || 'Tất cả môn'} · ${selected.topic || 'Tất cả chủ đề'}`;

    const groups = subjectNames.map(title => {
      const names = [...new Set(assignments.filter(item => item.subject === title).map(item => item.topic))];
      return {title, items:names.map(name => {
        const questions = graded.filter(row => row.subject === title && row.topic === name).flatMap(row => row.questions);
        return topic(name, questions.filter(q => q.correct).length, questions.length);
      })};
    }).filter(group => group.items.length);
    const assessed = groups.flatMap(group => group.items.filter(item => item.enough).map(item => ({...item, subject:group.title})));
    const strengths = assessed.filter(item => item.pct >= 70).sort((a,b) => b.pct-a.pct);
    const weaknesses = assessed.filter(item => item.pct < 70).sort((a,b) => a.pct-b.pct);
    const describe = item => `${item.subject} · ${item.name}: ${item.ok}/${item.n} câu đạt đủ điểm (${item.pct}%).`;
    const goals = weaknesses.slice(0,2).map(item => `Ôn lại chủ đề ${item.name} của môn ${item.subject}, xem lời giải các câu chưa đạt đủ điểm.`);
    if (rows.length > graded.length) goals.push(`Theo dõi nhận xét cho ${rows.length - graded.length} bài đang chờ chấm trong phạm vi đã chọn.`);
    if (!goals.length) goals.push(graded.length ? 'Tiếp tục hoàn thành bài tập và xem lại nhận xét của giáo viên.' : 'Hoàn thành thêm bài tập để có dữ liệu theo dõi tiến bộ.');

    return {
      profile:Learnova.studentProfile(), filters:selected, filterError, scopeLabel,
      subjectOptions:subjectNames.map(name => ({name})), topicOptions:topics.map(name => ({name})),
      classes:[...new Set(assignments.map(item => item.cls))], period, subjects, weeks, axisMin, axisMid:(10+axisMin)/2,
      points:weeks.map(w => w.x+','+w.y).join(' '), chartLabel:'Điểm trung bình theo tuần: '+weeks.map(w => w.valueText).join('; '),
      trend:weeks.length < 2 ? 'Cần thêm dữ liệu để so sánh theo tuần.' : difference === 0 ? 'Điểm trung bình ổn định so với tuần đầu.' : `Tuần gần nhất ${difference > 0 ? 'cao hơn' : 'thấp hơn'} tuần đầu ${format(Math.abs(difference))} điểm.`,
      weekCount:weeks.length, average:graded.length ? format(graded.reduce((sum,row) => sum+row.score, 0)/graded.length) : '—',
      completed:rows.length, total, completion:total ? Math.round(rows.length/total*100) : 0, gradedCount:graded.length, pending:rows.length-graded.length,
      hasGradedData:graded.length > 0, noGradedData:graded.length === 0, hasTopics:groups.length > 0, noTopics:groups.length === 0,
      emptyMessage:rows.length ? 'Các bài trong phạm vi này đang chờ chấm. Điểm và xu hướng sẽ xuất hiện sau khi được chấm.' : 'Chưa có bài đã nộp phù hợp với bộ lọc. Hãy đổi thời gian, môn học hoặc chủ đề.',
      groups,
      insights:[
        {css:'p-26', title:'Điểm mạnh', lines:strengths.length ? strengths.slice(0,2).map(describe) : ['Chưa có chủ đề đủ dữ liệu để xác định điểm mạnh trong phạm vi này.']},
        {css:'p-28', title:'Cần luyện thêm', lines:weaknesses.length ? weaknesses.slice(0,2).map(describe) : ['Chưa ghi nhận chủ đề cần cải thiện từ các nhóm đủ dữ liệu trong phạm vi này.']},
        {css:'p-29', title:'Mục tiêu tiếp theo', lines:goals},
      ],
    };
  };
})();

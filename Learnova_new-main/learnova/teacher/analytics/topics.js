import { QUESTIONS } from '../../assets/js/data.js';

// Danh mục chủ đề dùng chung với ngân hàng câu hỏi; không gán điểm tổng cho một chủ đề giả định.
export const TOPICS = [...new Map(QUESTIONS.filter(q => q.topic).map(q => {
  const id = `${q.subject}:${q.topic}`;
  return [id,{id,subject:q.subject,name:q.topic}];
})).values()];
export function topicOf(subject,question) {
  const name = question.topic || 'Chưa phân loại chủ đề';
  return TOPICS.find(t => t.subject === subject && t.name === name) || {id:`${subject}:${name}`,subject,name};
}

export type ReportStyle = '정형 보고서 (HR 제출용)' | '코칭 피드백 (1:1 면담용)' | '핵심 요약 (업무 노트용)';

export interface FormData {
  memberName: string;
  purpose: string;
  strengths: string;
  improvements: string;
  plan: string;
  reportStyle: ReportStyle;
}
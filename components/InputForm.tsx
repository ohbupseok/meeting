import React, { useState } from 'react';
import { FormData, ReportStyle } from '../types';
import { MEETING_PURPOSES, REPORT_STYLES } from '../constants';
import { MagicPasteModal } from './MagicPasteModal';
import { MagicWandIcon, TagIcon, ChartIcon } from './icons';
import { CompetencySelector } from './CompetencySelector';
import { ToneChecker } from './ToneChecker';

interface InputFormProps {
  formData: FormData;
  setFormData: React.Dispatch<React.SetStateAction<FormData>>;
  onSubmit: (e: React.FormEvent) => void;
  isLoading: boolean;
  apiKey: string;
  includeChart: boolean;
  setIncludeChart: (value: boolean) => void;
}

export const InputForm: React.FC<InputFormProps> = ({ formData, setFormData, onSubmit, isLoading, apiKey, includeChart, setIncludeChart }) => {
  const [isMagicModalOpen, setIsMagicModalOpen] = useState(false);
  const [showStrengthTags, setShowStrengthTags] = useState(false);
  const [showImprovementTags, setShowImprovementTags] = useState(false);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleStyleChange = (style: ReportStyle) => {
    setFormData(prev => ({ ...prev, reportStyle: style }));
  };

  const handleMagicPasteConfirm = (data: { strengths: string; improvements: string; plan: string }) => {
    setFormData(prev => ({
      ...prev,
      strengths: data.strengths || prev.strengths,
      improvements: data.improvements || prev.improvements,
      plan: data.plan || prev.plan,
    }));
  };

  const appendText = (field: keyof FormData, text: string) => {
    setFormData(prev => {
      const current = prev[field] as string;
      const separator = current.trim().length > 0 ? '\n' : '';
      return { ...prev, [field]: `${current}${separator}- ${text}` };
    });
  };

  const updateField = (field: keyof FormData, text: string) => {
      setFormData(prev => ({ ...prev, [field]: text }));
  };

  const isFormValid = formData.memberName && formData.strengths && formData.improvements;

  return (
    <>
      <form onSubmit={onSubmit} className="space-y-8 relative">
        <div className="absolute top-0 right-0 -mt-14 md:-mt-16">
           <button
             type="button"
             onClick={() => setIsMagicModalOpen(true)}
             className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-violet-600 to-indigo-600 text-white rounded-full shadow-md hover:shadow-lg hover:from-violet-700 hover:to-indigo-700 transition-all transform hover:-translate-y-0.5 text-sm font-semibold"
           >
             <MagicWandIcon className="w-4 h-4" />
             매직 노트
           </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="memberName" className="block text-sm font-medium text-slate-700 mb-1">구성원 이름</label>
            <input
              type="text"
              id="memberName"
              name="memberName"
              value={formData.memberName}
              onChange={handleChange}
              placeholder="예: 김민준"
              className="block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
              required
            />
          </div>
          <div>
            <label htmlFor="purpose" className="block text-sm font-medium text-slate-700 mb-1">면담 목적</label>
            <select
              id="purpose"
              name="purpose"
              value={formData.purpose}
              onChange={handleChange}
              className="block w-full px-3 py-2 border border-slate-300 bg-white rounded-md shadow-sm focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
            >
              {MEETING_PURPOSES.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="strengths" className="block text-sm font-medium text-slate-700">강점 & 주요 성과</label>
            <button
                type="button"
                onClick={() => setShowStrengthTags(!showStrengthTags)}
                className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
            >
                <TagIcon className="w-3 h-3" />
                {showStrengthTags ? '추천 닫기' : '추천 문구'}
            </button>
          </div>
          
          {showStrengthTags && (
             <CompetencySelector 
                type="strength" 
                onSelect={(text) => appendText('strengths', text)} 
             />
          )}

          <textarea
            id="strengths"
            name="strengths"
            rows={4}
            value={formData.strengths}
            onChange={handleChange}
            placeholder="예: 3분기 알파 프로젝트에서 뛰어난 데이터 분석 능력으로 프로세스를 15% 개선함. 복잡한 데이터를 시각화하여 팀의 의사결정 속도를 높이는 데 기여함."
            className="block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 mt-2"
            required
          ></textarea>
          
          <div className="flex justify-between items-start">
             <p className="mt-2 text-sm text-slate-500">객관적인 사실과 데이터를 기반으로 작성해 주세요.</p>
             <ToneChecker 
                text={formData.strengths} 
                type="strength" 
                apiKey={apiKey} 
                onApply={(text) => updateField('strengths', text)} 
             />
          </div>
        </div>

        <div>
          <div className="flex justify-between items-center mb-1">
            <label htmlFor="improvements" className="block text-sm font-medium text-slate-700">개선 & 성장 필요 영역</label>
            <button
                type="button"
                onClick={() => setShowImprovementTags(!showImprovementTags)}
                className="text-xs flex items-center gap-1 text-indigo-600 hover:text-indigo-800 font-medium"
            >
                <TagIcon className="w-3 h-3" />
                {showImprovementTags ? '추천 닫기' : '추천 문구'}
            </button>
          </div>

          {showImprovementTags && (
             <CompetencySelector 
                type="improvement" 
                onSelect={(text) => appendText('improvements', text)} 
             />
          )}

          <textarea
            id="improvements"
            name="improvements"
            rows={4}
            value={formData.improvements}
            onChange={handleChange}
            placeholder="예: 여러 업무가 동시에 진행될 때 우선순위 설정에 어려움을 겪음. 이로 인해 일부 업무 마감이 지연되는 경우가 발생함."
            className="block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500 mt-2"
            required
          ></textarea>
          
          <div className="flex justify-between items-start">
             <p className="mt-2 text-sm text-slate-500">개선이 필요한 구체적인 행동이나 상황을 명시해 주세요.</p>
             <ToneChecker 
                text={formData.improvements} 
                type="improvement" 
                apiKey={apiKey} 
                onApply={(text) => updateField('improvements', text)} 
             />
          </div>
        </div>
        
        <div>
          <label htmlFor="plan" className="block text-sm font-medium text-slate-700 mb-1">향후 실행 계획 (선택)</label>
          <textarea
            id="plan"
            name="plan"
            rows={2}
            value={formData.plan}
            onChange={handleChange}
            placeholder="예: Asana를 활용한 체계적인 업무 관리 방법 교육, 주간 단위 계획/결과 리뷰 진행"
            className="block w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm placeholder-slate-400 focus:outline-none focus:ring-indigo-500 focus:border-indigo-500"
          ></textarea>
           <p className="mt-2 text-sm text-slate-500">구체적인 계획이 있다면 작성해 주세요. AI가 SMART 원칙에 맞춰 발전시켜 드립니다.</p>
        </div>

        <div>
          <h3 className="text-sm font-medium text-slate-700 mb-2">보고서 스타일 선택</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {REPORT_STYLES.map(style => (
              <div
                key={style.value}
                onClick={() => handleStyleChange(style.value)}
                className={`p-4 border rounded-lg cursor-pointer transition-all ${formData.reportStyle === style.value ? 'bg-indigo-50 border-indigo-500 ring-2 ring-indigo-500' : 'bg-white border-slate-300 hover:border-slate-400'}`}
              >
                <h4 className="font-semibold text-slate-800">{style.label}</h4>
                <p className="text-sm text-slate-500 mt-1">{style.description}</p>
              </div>
            ))}
          </div>
        </div>
        
        <div className="flex items-center justify-between bg-slate-50 p-3 rounded-lg border border-slate-200">
             <div className="flex items-center gap-2">
                 <div className="bg-indigo-100 p-1.5 rounded-full text-indigo-600">
                    <ChartIcon className="w-4 h-4" />
                 </div>
                 <div>
                     <span className="text-sm font-medium text-slate-800 block">시각적 분석 차트 포함</span>
                     <span className="text-xs text-slate-500">AI가 입력 내용을 분석하여 역량 점수 그래프를 함께 생성합니다.</span>
                 </div>
             </div>
             <label className="relative inline-flex items-center cursor-pointer">
                <input 
                    type="checkbox" 
                    className="sr-only peer" 
                    checked={includeChart}
                    onChange={(e) => setIncludeChart(e.target.checked)}
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-indigo-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-indigo-600"></div>
            </label>
        </div>

        <div>
          <button
            type="submit"
            disabled={!isFormValid || isLoading}
            className="w-full flex justify-center py-3 px-4 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 disabled:bg-slate-400 disabled:cursor-not-allowed"
          >
            {isLoading ? '생성 중...' : '보고서 자동 생성'}
          </button>
        </div>
      </form>

      <MagicPasteModal 
        isOpen={isMagicModalOpen}
        onClose={() => setIsMagicModalOpen(false)}
        onConfirm={handleMagicPasteConfirm}
        apiKey={apiKey}
      />
    </>
  );
};

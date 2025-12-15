import { GoogleGenAI } from "@google/genai";
import { FormData } from '../types';

const generatePrompt = (data: FormData, instruction?: string): string => {
  const { memberName, purpose, strengths, improvements, plan, reportStyle } = data;

  const styleGuide = {
    '정형 보고서 (HR 제출용)': `
      - **출력 형식:** '핵심 요약', '면담 요약 및 핵심 평가', '주요 협의 내용 및 목표 설정', '후속 조치(Action Plan)'의 4단 구조를 반드시 따릅니다.
      - **톤앤매너:** 객관적이고 전문적인 HR 문서 톤을 유지하며, 구성원의 성장을 돕는 건설적인 언어를 사용합니다.
      - **특징:** 모든 내용을 상세하고 논리적으로 서술하며, 중요한 키워드나 소제목은 **굵은 글씨**로 강조합니다.
    `,
    '코칭 피드백 (1:1 면담용)': `
      - **출력 형식:** ${memberName}님에게 직접 이야기하는 듯한 대화체 형식의 글입니다. 서론(긍정적 시작), 본론(강점/성장기회), 결론(실행계획/지지)의 자연스러운 흐름을 따릅니다.
      - **톤앤매너:** 부드럽고 지지적이며, 격려하는 코칭 톤을 유지합니다. '개선점'이라는 단어 대신 '성장 기회', '발전 영역' 등의 긍정적인 표현을 사용합니다.
      - **특징:** 딱딱한 보고서가 아닌, 면담 시 참고할 수 있는 스크립트처럼 작성합니다.
    `,
    '핵심 요약 (업무 노트용)': `
      - **출력 형식:** 모든 내용을 불렛 포인트(bullet point, 예: '- 내용')로만 간결하게 요약합니다.
      - **톤앤매너:** 군더더기 없는 간결하고 명료한 톤을 사용합니다.
      - **특징:** '강점(Strengths)', '성장 영역(Opportunities)', '실행 계획(Action Items)' 세 가지 항목으로만 명확하게 구분하여 작성합니다.
    `,
  };

  return `
[역할]
당신은 세계 최고의 HR 리더십 코칭 전문가입니다.

[과업]
아래 제공된 정보를 바탕으로, 사용자가 요청한 '${reportStyle}' 스타일에 맞춰 면담 결과 문서를 작성합니다. 모든 결과는 항상 한국어로 작성되어야 합니다.

[입력 정보]
1.  **구성원 이름:** ${memberName}
2.  **면담 목적:** ${purpose}
3.  **강점 및 주요 성과:**
    ${strengths}
4.  **개선 및 성장 필요 영역:**
    ${improvements}
5.  **향후 실행 계획(요약):**
    ${plan}

[보고서 스타일별 작성 지침]
'${reportStyle}' 스타일에 대한 다음 지침을 반드시 준수하여 결과물을 생성해 주세요.
${styleGuide[reportStyle]}

[공통 지침]
- **핵심 요약 자동 생성 ('정형 보고서' 한정):** '정형 보고서' 스타일을 요청받았을 경우, 전체 내용을 2~3 문장으로 요약한 '핵심 요약(Executive Summary)'을 보고서 가장 처음에 반드시 포함시켜 주세요.
- **SMART 원칙 적용:** '향후 실행 계획'을 구체화할 때, SMART(Specific, Measurable, Achievable, Relevant, Time-bound) 원칙을 자연스럽게 녹여내어 전문성을 더해주세요.
- **개인화:** '구성원'이라는 일반적인 단어 대신, "${memberName}"이라는 이름을 사용하여 보고서를 개인화해주세요.

${instruction ? `\n[추가 요청사항]\n${instruction}\n` : ''}

---
이제 위의 모든 지침에 따라, "${memberName}"님을 위한 면담 결과 문서를 작성해 주세요.
`;
};

export const generateReport = async (data: FormData, apiKey: string, instruction?: string, signal?: AbortSignal): Promise<string> => {
  if (!apiKey) {
    throw new Error("API Key가 설정되지 않았습니다. 설정 버튼을 눌러 키를 등록해주세요.");
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const model = 'gemini-2.5-flash';
    const prompt = generatePrompt(data, instruction);
    
    // The SDK does not directly support AbortSignal for generateContent.
    // The cancellation is handled in the App component by checking signal.aborted.
    // This design prevents state updates after cancellation.
    const responsePromise = ai.models.generateContent({
      model,
      contents: prompt,
    });

    const response = await responsePromise;

    if (signal?.aborted) {
      throw new Error("Generation was cancelled.");
    }

    return response.text || "생성된 내용이 없습니다.";
  } catch (error: any) {
    if (error.name === 'AbortError' || error.message === "Generation was cancelled.") {
      console.log("Report generation was cancelled by the user.");
      throw new Error("보고서 생성이 취소되었습니다.");
    }
    console.error("Error generating report:", error);
    
    if (error.message?.includes('API key')) {
        throw new Error("유효하지 않은 API Key입니다. 키를 확인해주세요.");
    }

    throw new Error(error.message || "보고서 생성 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
  }
};

export const rewriteText = async (selection: string, instruction: string, context: string, apiKey: string): Promise<string> => {
    if (!apiKey) throw new Error("API Key needed");

    try {
        const ai = new GoogleGenAI({ apiKey });
        const prompt = `
            Role: Professional HR Editor.
            Task: Rewrite the "Target Text" based on the "Instruction", ensuring it flows naturally within the "Full Context" of the performance review.
            Language: Korean.
            Tone: Professional, constructive, and consistent with the overall report.

            Full Context (for reference):
            "${context.substring(0, 1000)}..." 

            Target Text (to be rewritten):
            "${selection}"

            Instruction:
            "${instruction}"

            Rule: Return ONLY the rewritten text for the target section. Do not add quotes, markdown blocks, or explanations. Maintain existing formatting styles (like bolding) if appropriate.
        `;

        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        return response.text?.trim() || selection;
    } catch (e) {
        console.error("Rewrite failed", e);
        throw new Error("텍스트 수정에 실패했습니다.");
    }
};

export const validateApiKey = async (apiKey: string): Promise<boolean> => {
  if (!apiKey) return false;
  try {
    const ai = new GoogleGenAI({ apiKey });
    // Minimal request to test connection
    await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: 'Test',
    });
    return true;
  } catch (e) {
    console.error("API Key validation failed:", e);
    return false;
  }
};

export const parseMagicNote = async (note: string, apiKey: string): Promise<{ strengths: string; improvements: string; plan: string }> => {
  if (!apiKey) {
    throw new Error("API Key가 필요합니다.");
  }

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
      You are an HR assistant. 
      Read the following raw notes regarding a team member's performance.
      Categorize and extract the information into three sections: 
      1. strengths (What went well, achievements)
      2. improvements (Areas for growth, weaknesses, problems)
      3. plan (Future actions, goals, suggestions)

      Input Note:
      "${note}"

      **Rules:**
      - Return ONLY a valid JSON object. Do not include markdown formatting (like \`\`\`json).
      - The keys must be "strengths", "improvements", and "plan".
      - Summarize the points clearly in Korean.
      - If a section has no relevant information in the note, leave it as an empty string.
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
    });

    const text = response.text;
    if (!text) throw new Error("No response from AI");

    // Clean up potential markdown code blocks if the model adds them despite instructions
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    return JSON.parse(cleanedText);
  } catch (error) {
    console.error("Error parsing magic note:", error);
    throw new Error("매직 노트 분석 중 오류가 발생했습니다.");
  }
};

export const analyzeTone = async (text: string, type: 'strength' | 'improvement', apiKey: string): Promise<{ score: number; advice: string; refined: string }> => {
  if (!apiKey) throw new Error("API Key needed");
  
  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
      Role: Professional HR Consultant.
      Task: Analyze the tone and quality of the following performance review snippet (Category: ${type}).
      Target Language: Korean.

      Input Text:
      "${text}"

      Criteria for Evaluation:
      1. Objectivity: Is it based on facts/data rather than vague feelings? (e.g., "improved by 15%" vs "did good")
      2. Specificity: Is it clear what action was taken?
      3. Tone: Is it professional, constructive, and non-emotional? (For improvements, is it non-violent?)

      Output (JSON format only):
      {
        "score": (integer 0-100),
        "advice": (string, 1 brief sentence in Korean about what to improve. e.g. "더 구체적인 수치를 포함하면 좋습니다." or "감정적인 표현을 배제하세요."),
        "refined": (string, a rewritten version of the input text in perfect professional HR tone. Keep the original meaning but make it objective and constructive.)
      }
    `;

    const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
    });

    const outputText = response.text;
    if(!outputText) throw new Error("No response");

    const cleanedText = outputText.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanedText);

  } catch (e) {
      console.error("Tone analysis failed", e);
      throw new Error("톤앤매너 분석에 실패했습니다.");
  }
};

export interface CompetencyScores {
  performance: number;
  communication: number;
  initiative: number;
  problemSolving: number;
  growthPotential: number;
  summary: string;
}

export const analyzeCompetency = async (data: FormData, apiKey: string): Promise<CompetencyScores> => {
  if (!apiKey) throw new Error("API Key needed");

  try {
    const ai = new GoogleGenAI({ apiKey });
    const prompt = `
      Role: HR Data Analyst.
      Task: Analyze the following performance review input data and score the employee on 5 key competencies (1-10 scale).
      
      Input Data:
      - Strengths: "${data.strengths}"
      - Improvements: "${data.improvements}"
      - Plan: "${data.plan}"

      Competencies to Score (1=Poor, 5=Average, 10=Excellent):
      1. Performance (업무 성과): Based on achievements and output quality.
      2. Communication (소통 능력): Collaboration, listening, and clarity.
      3. Initiative (주도성): Proactivity and ownership.
      4. Problem Solving (문제 해결): Analytical thinking and solution-finding.
      5. Growth Potential (성장 잠재력): Willingness to learn and adapt.

      Also provide a 1-sentence summary of the analysis in Korean.

      Output JSON Format (Strictly JSON only):
      {
        "performance": number,
        "communication": number,
        "initiative": number,
        "problemSolving": number,
        "growthPotential": number,
        "summary": "string (Korean)"
      }
    `;

    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: { responseMimeType: "application/json" }
    });

    const text = response.text;
    if (!text) throw new Error("No response");
    
    // Sometimes models wrap JSON in markdown blocks despite config
    const cleanedText = text.replace(/```json/g, '').replace(/```/g, '').trim();
    return JSON.parse(cleanedText);

  } catch (e) {
    console.error("Competency analysis failed", e);
    // Return default values in case of error
    return {
      performance: 0,
      communication: 0,
      initiative: 0,
      problemSolving: 0,
      growthPotential: 0,
      summary: "분석을 완료하지 못했습니다."
    };
  }
};

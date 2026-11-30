export type Area = {
  id: string;
  name: string;
  summary: string;
};

export type Layer = {
  id: string;
  name: string;
  question: string;
  areas: Area[];
};

export const layers: Layer[] = [
  {
    id: 'A',
    name: '기반 이론',
    question: '왜 학습이 되는가',
    areas: [
      { id: 'A1', name: '수학', summary: '선형대수, 행렬미분, 확률과 통계, 정보이론, 최적화 이론' },
      { id: 'A2', name: '학습 이론과 고전 ML', summary: '일반화, bias-variance, 정규화, 평가지표, 트리와 SVM, 클러스터링' },
    ],
  },
  {
    id: 'B',
    name: '모델',
    question: '무엇을 계산하는가',
    areas: [
      { id: 'B1', name: '신경망 학습 원리', summary: '역전파, 초기화, 옵티마이저, 학습 불안정성' },
      { id: 'B2', name: '아키텍처', summary: 'CNN, RNN, Transformer, SSM, MoE, attention 변형, 위치 인코딩' },
      { id: 'B3', name: '생성 모델', summary: '자기회귀, VAE, GAN, diffusion, flow matching' },
      { id: 'B4', name: '학습 패러다임', summary: '자기지도학습, 전이학습과 PEFT, 강화학습 기초, 정렬, 증류, scaling law' },
      { id: 'B5', name: '해석가능성과 안전', summary: 'probing, 회로 분석, 견고성, red teaming' },
    ],
  },
  {
    id: 'C',
    name: '데이터와 평가',
    question: '무엇으로 배우고 어떻게 재는가',
    areas: [
      { id: 'C1', name: '데이터', summary: '수집, 정제, 중복제거, 토크나이저, 데이터 혼합, 합성 데이터' },
      { id: 'C2', name: '평가', summary: '벤치마크 설계와 오염, LLM-as-judge, 통계적 유의성, A/B 테스트' },
    ],
  },
  {
    id: 'D',
    name: '시스템',
    question: '하드웨어 위에서 어떻게 도는가',
    areas: [
      { id: 'D1', name: '수치와 하드웨어', summary: '부동소수점, GPU 실행 모델, 메모리 계층, roofline, 인터커넥트' },
      { id: 'D2', name: '커널과 컴파일러', summary: 'CUDA, Triton, GEMM과 attention 커널, 연산 융합, torch.compile' },
      { id: 'D3', name: '분산과 통신', summary: 'collective 통신, DP, ZeRO, FSDP, TP, PP, EP' },
      { id: 'D4', name: '학습 시스템', summary: '학습 메모리 계산, 혼합 정밀도 학습, checkpointing, MFU, 장애 복구' },
      { id: 'D5', name: '추론 시스템', summary: 'KV 캐시, 배칭, 양자화 적용, speculative decoding, 서빙, 온디바이스' },
    ],
  },
  {
    id: 'E',
    name: '응용',
    question: '무엇을 만드는가',
    areas: [
      { id: 'E1', name: '도메인 태스크', summary: '검출과 분할, NLP, 음성, VLM, 추천과 검색' },
      { id: 'E2', name: 'LLM 응용', summary: 'RAG, 에이전트와 tool use, 파인튜닝 전략' },
      { id: 'E3', name: 'ML 시스템 디자인과 MLOps', summary: '설계 면접, 피처 스토어, 모니터링, 드리프트' },
    ],
  },
];

export const areas: Area[] = layers.flatMap((l) => l.areas);
export const areaIds = areas.map((a) => a.id) as [string, ...string[]];
export const areaById = (id: string) => areas.find((a) => a.id === id);
export const layerOf = (areaId: string) => layers.find((l) => l.id === areaId[0]);

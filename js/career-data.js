/* career-data.js — the words on the career page. Edit here; nothing else needs to change.
   JOBS play from top to bottom, first on the left, then right, left, right ... Add or remove as many as you like.
   Every text has a Japanese (ja) and an English (en) version.
   Add `sample: true` to a job to show a "Sample" tag while its text is a placeholder. */
window.Story = Object.assign(window.Story || {}, {
  JOBS: [
    { company: 'Tokyo System Consulting, Inc.', role: { ja: 'フルスタック開発者', en: 'Full Stack Developer' }, period: { ja: '2019年10月 – 2021年7月', en: 'Oct 2019 – Jul 2021' },
      text: { ja: '英国の音楽金融企業向けに、ゼロ知識証明を使ったロイヤリティ前払いプラットフォームを開発。医療文書の抽出システムでは、542項目で精度98.2%を達成しました。', en: 'Built a zero-knowledge royalty-advance platform for a UK music-finance client, and a medical document-extraction pipeline with 98.2% accuracy across 542 fields.' } },
    { company: 'GrumBuild', role: { ja: 'ブロックチェーン開発者（業務委託）', en: 'Blockchain Developer (Contract)' }, period: { ja: '2021年8月 – 2024年11月', en: 'Aug 2021 – Nov 2024' },
      text: { ja: 'BNB Chain上のフリーランス向けマーケットで、37件のプルリクエストをマージ。エスクロー契約、USDT/USDC決済、紛争対応、リアルタイムチャットを開発しました。', en: 'Delivered 37 merged pull requests for a BNB Chain freelance marketplace: per-job escrow contracts, USDT/USDC payments, dispute workflows and real-time chat.' } },
    { company: { ja: '個人事業（業務委託）', en: 'Self-Employed (Contract)' }, role: { ja: 'AIエンジニア', en: 'AI Engineer' }, period: { ja: '2024年12月 – 2026年8月', en: 'Dec 2024 – Aug 2026' },
      text: { ja: '英語の依頼文を医療システムの連携コードに変換する8Bモデルをファインチューニング。8,901件のベンチマークでエラーゼロを記録し、オンプレミスで導入しました。', en: 'Fine-tuned an 8B model that turns plain-English requests into healthcare integration code. It made zero errors on an 8,901-case benchmark and runs on-premise.' } },
    { company: { ja: '個人事業', en: 'Self-Employed' }, role: { ja: 'AI・ブロックチェーンエンジニア', en: 'AI & Blockchain Engineer' }, period: { ja: '2026年10月 – 現在', en: 'Oct 2026 – Present' },
      text: { ja: 'スマートコントラクトの監査、セキュリティ診断、フルスタック開発を担当。MetalBear mirrordやKubeshop Testkubeなどに、14件の修正がマージされました。', en: 'Smart contract audits, security reviews and full-stack products. 14 fixes merged into projects including MetalBear mirrord and Kubeshop Testkube.' } },
  ],
  /* what the bear says at the start and at the end */
  HELLO: { ja: 'はじめまして！\nTaishi Hasegawaです。\nこれまでの経歴を\nご紹介します。', en: 'Hello! I’m Taishi Hasegawa,\nan AI and blockchain engineer.\nLet me show you my work.' },
  FINALE: { ja: '一緒に、革新的なものを\nつくりましょう！', en: 'Let’s create something\ninnovative together!' },
  WORDS: {
    ja: { doc: '経歴紹介', heading: '経歴紹介', about: '制作の流れ', load: '準備しています', jobs: '会社', play: '再生', pause: '一時停止', next: '次へ', again: 'もう一度見る', sample: 'サンプル' },
    en: { doc: 'My Background', heading: 'My background', about: 'The process', load: 'Getting ready', jobs: 'Companies', play: 'Play', pause: 'Pause', next: 'Next', again: 'Watch again', sample: 'Sample' },
  },
});

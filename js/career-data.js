/* career-data.js — the words on the career page. Edit here; nothing else needs to change.
   JOBS play from top to bottom, first on the left, then right, left, right ... Add or remove as many as you like.
   Every text has a Japanese (ja) and an English (en) version.
   IMPORTANT: the four jobs below are samples. Replace the text, then delete `sample: true` to remove the "Sample" tag. */
window.Story = Object.assign(window.Story || {}, {
  JOBS: [
    { sample: true, company: { ja: '会社名 A', en: 'Company A' }, role: { ja: '役職・担当', en: 'Your role' }, period: '20XX – 20XX',
      text: { ja: 'この会社で担当した仕事を、1〜2文で紹介します。どんなサービスに、どう関わったかを書きます。', en: 'One or two sentences about what you did here: the product you worked on and the part you were responsible for.' } },
    { sample: true, company: { ja: '会社名 B', en: 'Company B' }, role: { ja: '役職・担当', en: 'Your role' }, period: '20XX – 20XX',
      text: { ja: 'チームの規模や使った技術、自分が受け持った範囲を短くまとめます。', en: 'A short note on the team, the tools you used and the area you looked after.' } },
    { sample: true, company: { ja: '会社名 C', en: 'Company C' }, role: { ja: '役職・担当', en: 'Your role' }, period: '20XX – 20XX',
      text: { ja: '印象に残っている成果をひとつ。数字があると、より伝わりやすくなります。', en: 'One result you are proud of. A real number makes it easier to remember.' } },
    { sample: true, company: { ja: '会社名 D', en: 'Company D' }, role: { ja: '役職・担当', en: 'Your role' }, period: { ja: '20XX – 現在', en: '20XX – Present' },
      text: { ja: '現在の仕事と、これから力を入れていきたいことを紹介します。', en: 'What you do today, and the kind of work you want to do next.' } },
  ],
  /* what the bear says at the start and at the end */
  HELLO: { ja: 'はじめまして！\nこれまでの経歴を\nご紹介します。', en: 'Hello!\nLet me show you\nwhere I’ve worked.' },
  FINALE: { ja: '一緒に、革新的なものを\nつくりましょう！', en: 'Let’s create something\ninnovative together!' },
  WORDS: {
    ja: { doc: '経歴紹介', heading: '経歴紹介', about: '制作の流れ', load: '準備しています', jobs: '会社', play: '再生', pause: '一時停止', next: '次へ', again: 'もう一度見る', sample: 'サンプル' },
    en: { doc: 'My Background', heading: 'My background', about: 'The process', load: 'Getting ready', jobs: 'Companies', play: 'Play', pause: 'Pause', next: 'Next', again: 'Watch again', sample: 'Sample' },
  },
});

/* story.js — the script. Edit the words or the link here; nothing else needs to change.
   c = お客様 (suit bear), m = 制作者 (you). Lines break where \n is written.
   Every text has a Japanese (ja) and an English (en) version; lang.js picks the one to show. */
window.Story = Object.assign(window.Story || {}, {
  /* Paste your CrowdWorks profile URL here and a 「相談する」 button appears on the last screen. */
  CONTACT_URL: '',
  END: 104,
  SCENES: [
    { title: { ja: 'ご相談・ご依頼', en: 'Inquiry & Request' }, at: 5.6, c: { ja: 'こんなサービスを\n作りたいのですが、\nお願いできますか？', en: "I'd like to build\na service like this.\nCan you help?" }, m: { ja: 'もちろんです！\nぜひお手伝い\nさせてください！', en: "Of course!\nI'd love to\nhelp you!" }, ct: [5.9, 11.9], mt: [8.5, 11.9] },
    { title: { ja: 'ヒアリング・要件整理', en: 'Discovery & Scoping' }, at: 14.6, c: { ja: '目的や機能、\nイメージを\n詳しく教えて\nください！', en: "Let's go over\nthe goals, features\nand look in detail!" }, m: { ja: '承知しました！\nしっかり\nヒアリング\nしますね！', en: "Got it!\nI'll listen closely\nto what you need!" }, ct: [15.0, 20.9], mt: [18.0, 20.9] },
    { title: { ja: 'ご提案・お見積り', en: 'Proposal & Estimate' }, at: 23.2, c: { ja: '提案内容と\nお見積りを\nお願いします！', en: 'Could you send me\na proposal and\nan estimate?' }, m: { ja: 'こちらがご提案と\nお見積りです！', en: 'Here are your\nproposal and\nestimate!' }, ct: [23.6, 29.4], mt: [26.3, 29.4] },
    { title: { ja: 'ご発注・契約', en: 'Order & Contract' }, at: 31.7, c: { ja: '内容を確認しました！\nぜひお願いします！', en: "It all looks good!\nLet's go ahead!" }, m: { ja: 'ありがとうございます！\n精一杯がんばります！', en: "Thank you!\nI'll give it\nmy very best!" }, ct: [32.1, 38.0], mt: [35.2, 38.0] },
    { title: { ja: '設計・デザイン・開発', en: 'Design & Development' }, at: 40.6, m: { ja: '設計・デザインを\nもとに、丁寧に\n開発を進めます！', en: 'Building it with care,\nbased on the plan\nand the design!' }, mt: [41.5, 46.6] },
    { title: { ja: '中間報告・確認', en: 'Progress Review' }, at: 51.2, c: { ja: '進捗を確認\nさせてください！', en: 'Could I check\nthe progress?' }, m: { ja: 'こちらが進捗です！\nご確認をお願い\nします！', en: "Here's where we are!\nPlease take a look!" }, ct: [52.0, 57.5], mt: [54.3, 57.5] },
    { title: { ja: '修正・改善', en: 'Revisions & Polish' }, at: 60.1, c: { ja: 'ここをもう少し\nこうしたいです！', en: 'Could you adjust\nthis part a little?' }, m: { ja: '承知しました！\nすぐに対応\nしますね！', en: "Understood!\nI'll get right\non it!" }, ct: [60.5, 66.0], mt: [63.0, 66.0] },
    { title: { ja: '最終確認', en: 'Final Check' }, at: 68.6, c: { ja: '完璧です！\n問題ありません！', en: "It's perfect!\nNo issues at all!" }, m: { ja: 'ありがとうございます！', en: 'Thank you\nso much!' }, ct: [69.0, 74.4], mt: [71.7, 74.4] },
    { title: { ja: '納品・公開', en: 'Delivery & Launch' }, at: 77.1, c: { ja: '公開をお願いします！', en: 'Please take it live!' }, m: { ja: '納品・公開\n完了しました！', en: 'Delivered\nand launched!' }, ct: [77.5, 81.0], mt: [80.6, 83.8] },
    { title: { ja: '成功・喜び', en: 'Success & Joy' }, at: 89.2, c: { ja: '素晴らしい\nサービスに\nなりました！', en: 'It turned out\nto be a wonderful\nservice!' }, m: { ja: '一緒に成功を\nつくれて嬉しい\nです！', en: "I'm so happy\nwe made this\na success together!" }, ct: [89.7, 95.8], mt: [91.9, 95.8] },
  ],
  /* everything on the page outside the bubbles */
  WORDS: {
    ja: {
      doc: 'ご相談から成功まで', hero: 'ご相談から、<br>成功まで。', lead: 'はじめてのご依頼でも大丈夫。<br>制作の流れを、くまと一緒に<br class="s">たどってみましょう。',
      load: '準備しています', hint: 'スクロールで物語がはじまります', calm: '端末の設定に合わせて、<br>動きを控えて表示しています。', move: '動きをつけて見る',
      glad: '嬉しい！', end: '次は、<br>あなたの番です。', endLead: 'まずはお気軽にご相談ください。', contact: '相談する', again: 'もう一度見る',
      flow: '制作の流れ', about: '経歴紹介', chapters: 'チャプター', play: '自動再生', pause: '一時停止', banner: 'ご相談から成功・喜びまでの10ステップ',
      client: (t) => `お客様「${t}」`, maker: (t) => `制作者「${t}」`,
    },
    en: {
      doc: 'From Hello to Success', hero: 'From hello<br>to success.', lead: 'First time? No problem.<br>Follow the bears and see how a project comes together.',
      load: 'Getting ready', hint: 'Scroll to start the story', calm: 'Motion is reduced<br>to match your device settings.', move: 'Watch with motion',
      glad: 'So happy!', end: 'Now it’s<br>your turn.', endLead: 'Feel free to get in touch.', contact: 'Get in touch', again: 'Watch again',
      flow: 'How a project works', about: 'My background', chapters: 'Chapters', play: 'Autoplay', pause: 'Pause',
      client: (t) => `Client: “${t}”`, maker: (t) => `Creator: “${t}”`,
    },
  },
  /* lettering painted on the 3D props: [text, size] */
  PROPS: {
    ja: { goal: ['目的', 0.17], func: ['機能', 0.17], image: ['イメージ', 0.17], contract: ['契約書', 0.22], stamp: ['契約', 0.25], quote: ['お見積り', 0.165], money: ['¥', 0.17] },
    en: { goal: ['Goals', 0.17], func: ['Features', 0.15], image: ['Look', 0.17], contract: ['Contract', 0.22], stamp: ['SIGNED', 0.13], quote: ['Estimate', 0.165], money: ['$', 0.17] },
  },
});

// Hand-drawn pixel art for the site's little icons, one letter per pixel ('.' is see-through), all in the same style:
// a near-black outline, a highlight on the top-left and a shade on the right. PixelSprite draws them.
const GOLD = { k: '#140c04', y: '#ffd23f', w: '#fff6c8', o: '#c98c14', b: '#462d1e' };

export const POOP = { colors: { k: '#110a04', d: '#4a2a12', m: '#7a4a23', h: '#c48c4e', w: '#fffaf0' }, rows: [
  '.......kk.......', '......kmhk......', '.....kmmmhk.....', '....kddddddk....', '...kmmmmmmmhk...', '...kmmmmmmmmk...', '..kddddddddddk..',
  '.kmwwmmmmmwwmhk.', '.kmwkmmmmmwkmmk.', 'kmmmmmmmmmmmmmhk', 'kmmkmmmmmmmmkmmk', 'kdmmkkkkkkkkmmdk', '.kddddddddddddk.', '..kkkkkkkkkkkk..'] };

// the record trophy: a gold cup with handles and a dark plaque on the base
export const TROPHY = { colors: GOLD, rows: [
  '....kkkkkkkkkk....', '...kwyyyyyyyyok...', 'kkkkyyyyyyyyyokkkk', 'kyykwyyyyyyyyoky.k', 'ky.kwyyyyyyyyok.yk', 'ky.kyyyyyyyyyok.yk', '.kykwyyyyyyyyokyk.',
  '..kkyyyyyyyyyokk..', '....kyyyyyyyok....', '.....koyyyyok.....', '......kooook......', '.......kyok.......', '.......kyok.......', '......kyyook......',
  '.....kkkkkkkk.....', '....kbbbbbbbbk....', '....kbwwwwwwbk....', '....kbbbbbbbbk....', '...kkkkkkkkkkkk...'] };

// the milestone star
export const STAR = { colors: GOLD, rows: [
  '.......k.......', '......kwk......', '......kwk......', '.....kwyok.....', 'kkkkkwyyyokkkkk', 'kwwyyyyyyyyyook', '.kwyyyyyyyyyok.',
  '..kwyyyyyyyok..', '...kyyyyyyyk...', '...kyyyyyyok...', '..kyyyykyyyok..', '..kyyok.koyok..', '.kyok.....kook.', '.kkk.......kkk.'] };

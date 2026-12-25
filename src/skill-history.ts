import { createHash } from 'node:crypto';

// SHA-256 of every SKILL.md and references/usage.md this package has ever bundled.
// Init treats an installed file whose hash is listed as an unmodified bundled copy
// and upgrades or removes it; any other content is a user edit and is preserved.
// test/skill.test.mjs fails when the current skills/lambdadb/SKILL.md is missing, so
// every change to the bundled skill adds its hash here before release.
const bundledSkills = new Set([
  '114d174fe540f10e7afb73458cddcf60c73ddb80850436bb9252df3d1fa66b24',
  '4326662e0720fbeaab83d298b34c889581f951ffdd55f5886deae51267129afc',
  '0085b9355e0211394992113f087226af586217f5edaabda75459ceeb94eb230b',
  '43e90c5959df842a640019b74fb26b9ae6610edc749fa311ead3129b47dc1465',
  '25f048001cd5ed3ec52b33c533be4888a5b603a9e3b9008761bcd80ad72fe546', // 0.1.7
  'd09c0c2ddc948630a3b8d3e201dced3974e259475434287070302639a73b9656',
  'e9d0b28d996172f6129f59051698968ad650d2085f607e4d2c01fbba939067af',
  'c67d8dbddd0700b66d22977f3b1898aec7520608b2d02d97ab4e591a57fb22c0',
  '71d5f3c5fd212601342fb9b17cd90623745161bfe98794cd86aa946a1de18274',
  '0640abaa6f233828b4d3554cef11cd494e67a68a8f1d6c15500a53c9cd0bff1f',
  'b27310c20fb0a64524caa8686249e0fa723aa48639a1efa76dc933436a78baef', // 0.1.8
  '9bed465c36f3c6174a27ff6c92d89ffeebff3ecc6c54354c276a33eeb290fc03',
  '674233610eadcf348670999751fdd32f6b0f5d94ba8fe163b6c8c648eab924f7',
  'ea2ae1f08e78fcd325629c99f400bc3e86d83d32cbd5c4940ed22e66ccdf986d',
  '4e464904fab0b23aeed76aa8c933997557887ac973857b5d575668455239cdc6',
  'a669e51a03de65a124d915f12af115b2d1bc6fe2590b56ce00f0ef8df93c9216',
  '19c82cd742af5a533eb62966309223521db409def5f7c19d5e09acd0bebf5f1c',
  '598b6d98726eca1684d682df06979b561ac6f5f95506675e7fa61d15c32fad18',
]);

// references/usage.md shipped with 0.1.7 and earlier; the skill is a single file now.
const bundledReferences = new Set([
  '6bc09d41f6f02018d2a13eec2e5ec1522f5684ae018f961de6174615f6709a36',
  '88678f72d8515b7516b7b50f564de60f08780fe70b526a24378c0098c18164cd',
  'cf9eb1ce17fb826702306c66b74280d513d00c137ddfcea1fffb6ecbc61f58b3',
  '98c5be44f383acd85f3d27f99bc87641ce85895c9d9c2a481bddde28ca317cf9', // 0.1.7
]);

export const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
// Checkouts and editors can add a BOM or CRLF line endings to an otherwise untouched copy.
const normalized = (text: string) => sha256(text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n'));
export const isBundledSkill = (text: string) => bundledSkills.has(normalized(text));
export const isBundledReference = (text: string) => bundledReferences.has(normalized(text));

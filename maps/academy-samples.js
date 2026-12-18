// Representative steps from the public Academy audit. Keep these outside the
// regular lesson directory until complete Unit 4–5 lesson exports are available.
const vocabulary = 'classroom ruler teacher bag page pencil school poster chair classmate crayon book line paper pen'.split(' ');
const phrases = ['mystery bag', 'blue bag', 'our classroom', 'a pencil', 'happy class'];
const tokens = [...new Set(phrases.flatMap(phrase => phrase.split(' ')))];
const sample = (unit, lesson, title, steps) => ({ map: 'pre-a1', unit, lesson, unitTitle: title, title, sampleStageCount: lesson===2?7:6, steps });
export const academySamples = [
  sample(4, 1, 'My Learning Space', [
    { index: 5, title: 'Word Practice', type: 'listen_choose_multi', layout: 'cloud',
      questions: [{ options: vocabulary.map(text => ({ text })), answer: [0, 1, 2, 3, 5, 6, 7, 8],
        transcript: 'classroom, ruler, teacher, bag, pencil, school, poster, chair', skill: 'vocabulary' }] },
    { index: 6, title: 'Word Challenge', type: 'listen_phrase_match',
      transcript: phrases.join('. '), tokens,
      questions: phrases.map(phrase => ({ answer: phrase.split(' '), skill: 'listening' })) }
  ]),
  sample(4, 2, 'My Learning Space', [
    { index: 7, title: 'Grammar Challenge', type: 'listen_find_error',
      questions: [{ prompt: 'It’s a chair.', transcript: 'It’s a desk.', answer: ['desk'], skill: 'grammar' }] }
  ]),
  sample(5, 1, 'Listen and Do!', [
    { index: 6, title: 'Word Challenge', type: 'card_match', skill: 'vocabulary',
      pairs: [['listen', 'nghe'], ['stand up', 'đứng lên'], ['sit down', 'ngồi xuống'],
        ['open', 'mở'], ['close', 'đóng']].map(pair => pair.map(text => ({ text }))) }
  ])
];

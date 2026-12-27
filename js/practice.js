import { translate as t } from './i18n.js';

const questions = [
  {
    prompt: ['Which service translates a domain name into an IP address?', 'कौन सी सेवा डोमेन नाम को IP पते में बदलती है?'],
    options: [['HTTP'], ['DNS'], ['SMTP']],
    answer: 1,
    why: ['DNS looks up the address a browser needs to reach a server.', 'DNS वह पता खोजता है जिससे ब्राउज़र सर्वर तक पहुँचता है।'],
  },
  {
    prompt: ['Which site can you use for a security exercise?', 'सुरक्षा अभ्यास के लिए कौन सी साइट चुननी चाहिए?'],
    options: [
      ['A lab you have permission to test', 'ऐसी लैब जहाँ जाँच की अनुमति है'],
      ['Any public website', 'कोई भी सार्वजनिक वेबसाइट'],
      ['Any site with a login page', 'लॉगिन वाली कोई भी साइट'],
    ],
    answer: 0,
    why: ['Public access does not grant permission to test. Stay within the agreed scope.', 'सार्वजनिक साइट पर जाँच की अनुमति अपने आप नहीं मिलती। तय सीमा में रहें।'],
  },
  {
    prompt: ['A report contains personal data. What should you do before sharing it?', 'रिपोर्ट में निजी जानकारी है। उसे साझा करने से पहले क्या करेंगे?'],
    options: [
      ['Post the full report publicly', 'पूरी रिपोर्ट सार्वजनिक कर दें'],
      ['Share unedited screenshots', 'बिना बदलाव के स्क्रीनशॉट भेजें'],
      ['Remove personal data and report privately', 'निजी जानकारी हटाकर गोपनीय तरीके से रिपोर्ट करें'],
    ],
    answer: 2,
    why: ['Share only the evidence the responsible team needs through its approved channel.', 'संबंधित टीम को सिर्फ़ ज़रूरी प्रमाण उसके निर्धारित माध्यम से भेजें।'],
  },
];

export function initPractice() {
  const root = document.getElementById('practice');
  if (!root) return;
  const count = root.querySelector('#practice-count');
  const progress = root.querySelector('.practice-track span');
  const prompt = root.querySelector('#practice-question');
  const choices = root.querySelector('#practice-choices');
  const feedback = root.querySelector('#practice-feedback');
  const next = root.querySelector('#practice-next');
  let index = 0;
  let selected = null;
  let score = 0;

  function render() {
    const question = questions[index];
    const answered = selected !== null;
    const last = index === questions.length - 1;
    count.textContent = `0${index + 1} / 0${questions.length}`;
    progress.style.width = ((index + Number(answered)) / questions.length) * 100 + '%';
    prompt.textContent = t(...question.prompt);
    choices.replaceChildren();
    question.options.forEach(([english, hindi = english], i) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = t(english, hindi);
      button.dataset.letter = String.fromCharCode(65 + i);
      button.disabled = answered;
      if (answered && i === question.answer) button.className = 'correct';
      else if (selected === i) button.className = 'incorrect';
      button.addEventListener('click', () => {
        selected = i;
        if (selected === question.answer) score++;
        render();
        next.focus();
      });
      choices.append(button);
    });
    feedback.textContent = '';
    next.hidden = !answered;
    if (!answered) return;

    const correct = question.options[question.answer];
    const verdict = selected === question.answer
      ? t('Correct!', 'सही जवाब!')
      : t(`The answer is “${correct[0]}”.`, `सही जवाब “${correct[1] || correct[0]}” है।`);
    const result = last ? t(` Score: ${score}/${questions.length}`, ` अंक: ${score}/${questions.length}`) : '';
    feedback.textContent = verdict + ' ' + t(...question.why) + result;
    next.textContent = last ? t('Try again', 'दोबारा कोशिश करें') : t('Next question →', 'अगला सवाल →');
  }

  next.addEventListener('click', () => {
    index = (index + 1) % questions.length;
    if (!index) score = 0;
    selected = null;
    render();
    prompt.focus();
  });
  document.addEventListener('portfolio-language', render);
  render();
  root.hidden = false;
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext.jsx';

// Demo Mode: selection ke liye guided 2-minute flow.
// Ye sirf dikhane ke liye hai — koi asli data save, badla ya delete nahi hota.
export const DEMO_STEPS = [
  {
    icon: '🌦️', route: '/dashboard',
    titleHi: 'Dashboard aur Mausam', titleEn: 'Dashboard and Weather',
    bigHi: '🌡️ 28°C', bigEn: '🌡️ 28°C',
    detailHi: 'DEMO mausam: aaj kam se kam 19°C, zyada se zyada 31°C, nami 62%, baarish ka chance 10%.',
    detailEn: 'DEMO weather: today min 19°C, max 31°C, humidity 62%, rain chance 10%.',
    speakHi: 'Bolne wali line: AgroSetu AI kisan ko subah hi aaj ka haal aur mausam bade aksharon me dikhata hai.',
    speakEn: 'Say this line: AgroSetu AI shows the farmer today’s condition and weather in big, simple words.',
  },
  {
    icon: '📸', route: '/ai',
    titleHi: 'Photo Jaanch', titleEn: 'Photo Check',
    bigHi: 'Fasal ki photo, turant salah', bigEn: 'Crop photo, instant advice',
    detailHi: 'DEMO jaanch: patte par daag dikh sakte hain. Khad ki kami aur suraksha salah simple Hindi me milti hai. Dawa ki exact matra nahi di jati, label padhne ko kaha jata hai.',
    detailEn: 'DEMO check: leaf spots may be visible. Nutrient deficiency and safety advice come in simple words. No exact chemical dose is given; read the label.',
    speakHi: 'Bolne wali line: Kisan photo kheenchta hai, app bimari aur khad ki kami ki salah deta hai.',
    speakEn: 'Say this line: The farmer takes a photo, and the app gives disease and nutrient advice.',
  },
  {
    icon: '💨', route: '/spray',
    titleHi: 'Aaj Spray Karein ya Nahi?', titleEn: 'Spray Today or Not?',
    bigHi: 'Aaj spray kar sakte hain ✅', bigEn: 'You can spray today ✅',
    detailHi: 'DEMO salah: hawa halki hai, baarish ka chance kam hai. Sahi samay shaam 4–6 baje. Mask pehnein, dawa ka label padhein.',
    detailEn: 'DEMO advice: wind is light and rain chance is low. Best time is 4–6 PM. Wear a mask and read the label.',
    speakHi: 'Bolne wali line: Mausam dekh kar app batata hai, aaj spray karein ya ruk jayein, taaki dawa aur paisa barbaad na ho.',
    speakEn: 'Say this line: Using weather, the app tells whether to spray today or wait, so money is not wasted.',
  },
  {
    icon: '⚖️', route: '/wazan',
    titleHi: 'Wazan Hisaab', titleEn: 'Weight Account',
    bigHi: '15 bori = 1112.6 kg', bigEn: '15 bags = 1112.6 kg',
    detailHi: 'DEMO hisaab: 1112.6 kg = 11 quintal 12.6 kg. ₹2,500 per quintal par kul ₹27,815. Slip print bhi ho sakti hai.',
    detailEn: 'DEMO account: 1112.6 kg = 11 quintal 12.6 kg. At ₹2,500 per quintal, total is ₹27,815. A slip can also be printed.',
    speakHi: 'Bolne wali line: Bori-bori wazan likhte hi total kg, quintal aur paisa turant nikal aata hai.',
    speakEn: 'Say this line: Bag by bag weight gives total kg, quintal and money instantly.',
  },
  {
    icon: '🏛️', route: '/schemes',
    titleHi: 'Sarkari Yojana', titleEn: 'Government Schemes',
    bigHi: 'Kaun, kaise, kaun se kagaz', bigEn: 'Who, how, which papers',
    detailHi: 'PM-KISAN, Fasal Bima, Kisan Credit Card jaisi yojana simple Hindi me. Ye app aavedan nahi bhejta aur guarantee nahi deta, aakhri faisla sarkar ka hai.',
    detailEn: 'Schemes like PM-KISAN, Crop Insurance and Kisan Credit Card in simple words. This app does not submit applications or guarantee approval.',
    speakHi: 'Bolne wali line: Kisan ko yojana, aavedan ka tareeka aur kagaz ek hi jagah simple Hindi me milte hain.',
    speakEn: 'Say this line: The farmer gets schemes, application steps and required papers in one simple place.',
  },
];

export function DemoMode() {
  const { lang } = useApp();
  const hi = lang === 'hi';
  const [step, setStep] = useState(0);
  const done = step >= DEMO_STEPS.length;
  const current = DEMO_STEPS[Math.min(step, DEMO_STEPS.length - 1)];

  return (
    <main className="demo-mode" aria-label={hi ? 'Demo Mode guided flow' : 'Demo Mode guided flow'}>
      <section className="demo-hero">
        <p className="demo-eyebrow">▶️ DEMO MODE · {hi ? '2 minute me pura project' : 'Full project in 2 minutes'}</p>
        <h1>{hi ? 'Demo Chalao, step-by-step dekho' : 'Run the demo, step by step'}</h1>
        <p>{hi
          ? 'Ye sirf dikhane wala DEMO hai. Isse aapka asli data save, badla ya delete nahi hoga.'
          : 'This is only a labelled DEMO. Your real data will not be saved, changed or deleted.'}</p>
        <div className="demo-progress" aria-label={hi ? 'Demo progress' : 'Demo progress'}>
          {DEMO_STEPS.map((s, i) => (
            <button key={s.route} type="button" className={'demo-dot' + (!done && i === step ? ' active' : '') + (done || i < step ? ' complete' : '')}
              onClick={() => setStep(i)} aria-label={`${i + 1}. ${hi ? s.titleHi : s.titleEn}`}>{i + 1}</button>
          ))}
          <span>{done ? (hi ? 'Demo pura ho gaya' : 'Demo complete') : `${hi ? 'Step' : 'Step'} ${step + 1} / ${DEMO_STEPS.length}`}</span>
        </div>
      </section>

      {!done ? (
        <section className="demo-step card" aria-live="polite">
          <p className="demo-step-icon" aria-hidden="true">{current.icon}</p>
          <p className="badge badge-demo">DEMO {hi ? 'data hai, asli data nahi badlega' : 'data, real data stays safe'}</p>
          <h2>{hi ? current.titleHi : current.titleEn}</h2>
          <p className="demo-big">{hi ? current.bigHi : current.bigEn}</p>
          <p className="demo-detail">{hi ? current.detailHi : current.detailEn}</p>
          <p className="demo-speak">🎤 {hi ? current.speakHi : current.speakEn}</p>
          <Link className="btn btn-secondary demo-open" to={current.route}>
            {hi ? 'Asli page khol kar dekhein' : 'Open the real page'} ›
          </Link>
        </section>
      ) : (
        <section className="demo-step card demo-summary" aria-live="polite">
          <p className="demo-step-icon" aria-hidden="true">🎉</p>
          <h2>{hi ? 'Demo pura ho gaya!' : 'Demo complete!'}</h2>
          <p className="demo-big">{hi ? 'Khet se munafa tak, ek hi app' : 'From farm to income, one app'}</p>
          <ul className="demo-summary-list">
            {DEMO_STEPS.map(s => <li key={s.route}>{s.icon} {hi ? s.titleHi : s.titleEn}</li>)}
          </ul>
          <p className="demo-speak">🎤 {hi
            ? 'Aakhri line: AgroSetu AI kisan ki roz ki pareshani ko simple Hindi, bade button aur sahi hisaab se asaan banata hai.'
            : 'Final line: AgroSetu AI makes the farmer’s daily work easy with simple language, big buttons and correct accounts.'}</p>
          <p className="demo-detail">{hi
            ? 'Sach baat: demo data DEMO likha hai, mandi bhav aur AI salah me demo mode saaf bataya jata hai.'
            : 'Honest note: demo data is labelled DEMO, and mandi prices and AI advice clearly show demo mode.'}</p>
        </section>
      )}

      <nav className="demo-controls" aria-label={hi ? 'Demo controls' : 'Demo controls'}>
        <button className="btn btn-secondary" type="button" disabled={step === 0} onClick={() => setStep(s => Math.max(0, s - 1))}>
          ‹ {hi ? 'Peeche' : 'Back'}
        </button>
        {!done ? (
          <button className="btn demo-next" type="button" onClick={() => setStep(s => s + 1)}>
            {step === DEMO_STEPS.length - 1 ? (hi ? 'Demo khatm karein' : 'Finish demo') : (hi ? 'Agla step' : 'Next step')} ›
          </button>
        ) : (
          <>
            <button className="btn btn-secondary" type="button" onClick={() => setStep(0)}>{hi ? 'Fir se chalao' : 'Run again'}</button>
            <Link className="btn demo-next" to="/dashboard">{hi ? 'Dashboard par jayein' : 'Go to Dashboard'} ›</Link>
          </>
        )}
      </nav>
    </main>
  );
}

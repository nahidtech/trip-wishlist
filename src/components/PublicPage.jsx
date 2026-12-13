import React from 'react';
import Icon from './Icon.jsx';
import RequestForm from './RequestForm.jsx';

const steps = [
  {
    number: '01',
    title: 'Tell us what you need',
    description: 'Add an item and any shopping details.',
    icon: 'clipboard',
  },
  {
    number: '02',
    title: 'Traveler reviews it',
    description: 'Every request lands on one private list.',
    icon: 'checkCircle',
  },
  {
    number: '03',
    title: 'Fingers crossed!',
    description: 'Your travel buddy does their best.',
    icon: 'package',
  },
];

export default function PublicPage({ onOpenDashboard }) {
  return (
    <>
      <main>
        <section className="hero-shell">
          <div className="hero-inner">
            <div className="hero-copy">
              <div className="hero-eyebrow"><span className="pulse-dot" /> MIFAT INDIA TRIP · TEAM WISHLIST</div>
              <h1>A little something <em>from India?</em></h1>
              <p className="hero-description">
                Your colleague is heading to India. Got something on your wishlist?
                Drop it here so nothing gets lost in a hundred chat messages.
              </p>

              <div className="hero-pills">
                <span><Icon name="check" size={15} /> Takes a minute</span>
                <span><Icon name="check" size={15} /> No login needed</span>
                <span><Icon name="check" size={15} /> Private requests</span>
              </div>

              <div className="hero-stamp" aria-hidden="true">
                <div className="stamp-icon"><Icon name="plane" size={30} /></div>
                <div>
                  <span className="stamp-title">GOOD THINGS TRAVEL</span>
                  <span className="stamp-copy">A thoughtful little favor, made simple.</span>
                </div>
                <Icon name="sparkles" size={24} className="stamp-sparkle" />
              </div>
            </div>
            <div className="form-column"><RequestForm /></div>
          </div>
          <div className="hero-decoration decor-circle-one" aria-hidden="true" />
          <div className="hero-decoration decor-circle-two" aria-hidden="true" />
        </section>

        <section className="how-section" aria-labelledby="how-title">
          <div className="section-heading">
            <div>
              <span className="section-kicker">EASY AS 1, 2, 3</span>
              <h2 id="how-title">One list. Zero confusion.</h2>
            </div>
            <p>Built for the small favors that make big trips feel even better.</p>
          </div>
          <div className="step-grid">
            {steps.map((step) => (
              <article className="step-card" key={step.number}>
                <div className="step-card-top">
                  <span className="step-number">{step.number}</span>
                  <div className="step-icon"><Icon name={step.icon} size={24} /></div>
                </div>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="footer-cta">
          <div>
            <span className="section-kicker">FOR THE TRAVELER</span>
            <h2>All requests. One organized view.</h2>
            <p>Check the wishlist, keep track of what you found, and export the list.</p>
          </div>
          <button className="outline-button" type="button" onClick={onOpenDashboard}>
            Open traveler dashboard <Icon name="arrow" size={18} />
          </button>
        </section>
      </main>
    </>
  );
}

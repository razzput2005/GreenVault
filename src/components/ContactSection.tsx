import React, { useState } from 'react';
import { defaultContact } from '../data/mockData';
import type { ContactForm } from '../types';
import { SectionTitle } from './SectionTitle';

type ContactSectionProps = {
  onSubmit: (payload: ContactForm) => Promise<void>;
};

const initialForm: ContactForm = {
  name: '',
  email: '',
  message: ''
};

export const ContactSection = ({ onSubmit }: ContactSectionProps) => {
  const [form, setForm] = useState(initialForm);
  const [status, setStatus] = useState('');

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await onSubmit(form);
    setStatus('Message saved.');
    setForm(initialForm);
  };

  return (
    <section id="contact" className="section-shell section-shell--tight">
      <div className="container">
        <div className="row g-4 align-items-start">
          <div className="col-lg-5">
            <SectionTitle
              eyebrow="Contact"
              title="Contact information"
              description="Use this section to send a message or view contact details."
            />
            <div className="contact-list reveal">
              {defaultContact.map((item) => (
                <div key={item} className="contact-list__item">
                  {item}
                </div>
              ))}
            </div>
          </div>
          <div className="col-lg-7">
            <form className="contact-card reveal reveal-delay" onSubmit={submit}>
              <div className="row g-3">
                <div className="col-md-6">
                  <label className="form-label">Name</label>
                  <input
                    className="form-control"
                    value={form.name}
                    onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
                    required
                  />
                </div>
                <div className="col-md-6">
                  <label className="form-label">Email</label>
                  <input
                    className="form-control"
                    type="email"
                    value={form.email}
                    onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
                    required
                  />
                </div>
                <div className="col-12">
                  <label className="form-label">Message</label>
                  <textarea
                    className="form-control"
                    rows={5}
                    value={form.message}
                    onChange={(event) => setForm((current) => ({ ...current, message: event.target.value }))}
                    required
                  />
                </div>
                <div className="col-12 d-flex justify-content-between align-items-center">
                  <button className="btn btn-success" type="submit">
                    Send message
                  </button>
                  {status ? <span className="contact-card__status">{status}</span> : null}
                </div>
              </div>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
};

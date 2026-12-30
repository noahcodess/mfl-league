// A password box with a Show button.
import React, { useState } from 'react';

export default function PasswordField({ id, label, ...input }) {
  const [show, setShow] = useState(false);
  return (
    <div className="af"><label htmlFor={id}>{label}</label>
      <span><input id={id} type={show ? 'text' : 'password'} autoCapitalize="none" spellCheck="false" {...input} /><button type="button" aria-pressed={show} aria-label={show ? 'Hide the password' : 'Show the password'} onClick={() => setShow(!show)}>{show ? 'Hide' : 'Show'}</button></span></div>
  );
}

// After the commissioner resets a coach's password: the temporary one (shown this once), what he has to do with it, and what the coach does next.
import React from 'react';
import Modal from './Modal.jsx';
import CopyButton from './CopyButton.jsx';

export default function TempPasswordModal({ result, onClose }) {
  if (!result) return null;
  return (
    <Modal className="ask inv" labelledBy="tmp-title">
      <div className="ask-say">
        <h2 id="tmp-title">New password for {result.username}</h2>
        <h3>What you have to do</h3>
        <p>Send this to them in a private message.</p>
        <div className="inv-code"><output>{result.tempPassword}</output><CopyButton text={result.tempPassword} label="Copy password" /></div>
        <h3>What they have to do</h3>
        <ol>
          <li>Open the site and press <b>Log in</b>.</li>
          <li>Log in as <b>{result.username}</b> with this password.</li>
          <li>Make their own password. You never see it.</li>
        </ol>
        <p className="inv-till">You won't see it again after you close this. If it gets lost, reset it again.</p>
      </div>
      <div className="ask-bar"><button type="button" className="ask-yes" onClick={onClose}>Done</button></div>
    </Modal>
  );
}

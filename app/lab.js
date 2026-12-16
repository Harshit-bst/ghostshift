const form = document.getElementById('practice');
form.onsubmit = (event) => event.preventDefault();
const email = document.getElementById('mail');
const label = email.labels[0];
const notes = {
  original: 'Baseline · One email field with its original identifier.',
  rename:
    'Recovery · A different ID, but the same unique label and name. Review should flag the rematch.',
  duplicate:
    'Blocked · Without the original ID, two email labels are ambiguous. Switch back to Original to recover.',
};
for (const button of document.querySelectorAll('[data-state]')) {
  button.onclick = () => {
    const state = button.dataset.state;
    email.id = state === 'original' ? 'mail' : 'mail-new';
    label.htmlFor = email.id;
    document.getElementById('second').hidden = state !== 'duplicate';
    for (const b of button.parentElement.children) b.setAttribute('aria-pressed', String(b === button));
    document.getElementById('explain').textContent = notes[state];
  };
}

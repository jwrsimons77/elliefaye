const form = document.querySelector('#reader');
const statusLine = form.querySelector('[role=status]');
const button = form.querySelector('button');
function selection() {
  const data = new FormData(form);
  return {...Object.fromEntries(data), genre: data.getAll('genre')};
}
function updatePlan() {
  const {who, months} = selection();
  const gift = who === 'gift';
  document.querySelector('#message').hidden = !gift;
  form.elements.message.disabled = !gift;
  const price = form.querySelector('[name=months]:checked').dataset.price;
  form.querySelector('output').textContent = months + ' books · £' + price/months + ' each · £' + price + ' total';
  statusLine.textContent = '';
}
form.addEventListener('input', updatePlan);
document.querySelectorAll('a[href="#plan"]').forEach(link => {
  link.onclick = () => {
    form.elements.who.value = link.matches('.gift') ? 'gift' : 'me';
    updatePlan();
  };
});
updatePlan();
if (button.type === 'button') button.onclick = () => {
  const {who, months, genre, message, notes} = selection();
  statusLine.textContent = [who === 'gift' ? 'A gift' : 'For you', months + ' monthly paperbacks',
    genre.join(', ') || 'Surprise selection', notes, message, 'Preview only. No order placed.'].filter(Boolean).join(' · ');
};
form.onsubmit = async event => {
  event.preventDefault();
  if (button.type === 'button') return;
  button.disabled = true;
  statusLine.textContent = 'Opening checkout…';
  try {
    const response = await fetch('/.netlify/functions/checkout', {
      method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(selection())
    });
    if (!response.ok) throw Error();
    location.assign((await response.json()).url);
  } catch {
    button.disabled = false;
    statusLine.textContent = 'Checkout is unavailable. Please try again later.';
  }
};
if (location.search === '?returned') statusLine.textContent = 'Welcome back. Check your email for a Stripe receipt to confirm payment.';

import './terminal-controls.css';
import { languageControls, localize, useLanguage, type TerminalLanguage } from './navigation-language';
export { currentLanguage, languageControls, localize, t, translatedText, type TerminalLanguage } from './navigation-language';

export function setTerminalLanguage(next: TerminalLanguage) {
  useLanguage(next);
  localize();
  window.dispatchEvent(new Event('design-terminal:language'));
}
const switcher = document.createElement('div');
switcher.className = 'terminal-language-site'; switcher.innerHTML = languageControls();
document.body.append(switcher);
localize();
document.addEventListener('click', event=>{
  const button=(event.target as Element).closest<HTMLButtonElement>('button');
  if(!button || button.disabled || button.closest('[inert]')) return;
  if(button.dataset.terminalLanguage) setTerminalLanguage(button.dataset.terminalLanguage as TerminalLanguage);
  // Independent decoration avoids overriding each control's layout transform.
  button.classList.remove('terminal-clicked');
  void button.offsetWidth;
  button.classList.add('terminal-clicked');
  window.setTimeout(()=>button.classList.remove('terminal-clicked'),380);
},true);

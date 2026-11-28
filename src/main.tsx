import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import { App } from './App';
import './styles.css';

render(<App />, document.getElementById('app')!);

// Service Worker: App offline verfügbar machen und Updates automatisch laden
if (import.meta.env.PROD) {
  registerSW({ immediate: true });
}

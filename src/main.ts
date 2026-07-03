import { mount } from 'svelte';
import App from './App.svelte';
import '@fontsource/special-elite';
import '@fontsource/courier-prime/400.css';
import '@fontsource/courier-prime/700.css';
import './styles/paper.css';

const app = mount(App, { target: document.getElementById('app')! });
export default app;

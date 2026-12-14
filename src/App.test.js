import { render, screen } from '@testing-library/react';
import { HashRouter } from 'react-router-dom';
import App from './App';

jest.setTimeout(20000);

test('renders app with landing content', async () => {
  render(
    <HashRouter>
      <App />
    </HashRouter>
  );
  const headingElement = await screen.findByRole("heading", { name: /Volunteer Your Skills/i }, { timeout: 10000 });
  expect(headingElement).toBeInTheDocument();
});

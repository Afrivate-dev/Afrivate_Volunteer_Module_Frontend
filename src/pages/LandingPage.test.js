import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import Landing from './Landing';

jest.mock('../services/api', () => ({
  opportunities: {
    list: jest.fn().mockResolvedValue([]),
  },
}));

const renderWithRouter = (component) => {
  return render(
    <MemoryRouter>
      {component}
    </MemoryRouter>
  );
};

describe('Landing', () => {
  test('renders main heading', () => {
    renderWithRouter(<Landing />);
    const headingElement = screen.getByRole("heading", { name: /Volunteer Your Skills/i });
    expect(headingElement).toBeInTheDocument();
  });

  test('renders sign up links', () => {
    renderWithRouter(<Landing />);
    const signUpLinks = screen.getAllByRole('link', { name: /Sign up/i });
    expect(signUpLinks.length).toBeGreaterThan(0);
    const hasSignupHref = signUpLinks.some((el) => el.getAttribute('href')?.match(/\/signup|\/login/));
    expect(hasSignupHref).toBe(true);
  });

  test('renders navigation with volunteering link', () => {
    renderWithRouter(<Landing />);
    const volunteeringLinks = screen.getAllByRole('link', { name: /Volunteering/i });
    expect(volunteeringLinks.length).toBeGreaterThan(0);
    const volunteeringLink = volunteeringLinks[0];
    expect(volunteeringLink).toBeInTheDocument();
    expect(volunteeringLink.getAttribute('href')).toBe('/available-opportunities');
  });

  test('category cards link to matching opportunity filters', () => {
    renderWithRouter(<Landing />);
    expect(screen.getByRole('link', { name: /Micro-Tasks/i }).getAttribute('href')).toBe(
      '/available-opportunities?type=micro-tasks'
    );
    expect(screen.getByRole('link', { name: /Remote Work/i }).getAttribute('href')).toBe(
      '/available-opportunities?mode=remote'
    );
    expect(screen.getByRole('link', { name: /Leadership/i }).getAttribute('href')).toBe(
      '/available-opportunities?type=leadership'
    );
  });
});
 
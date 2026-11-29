import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { CourseGuideSection } from './courseGuide';

describe('CourseGuideSection', () => {
  it('shows the AI study guide of a planned course in full', () => {
    render(
      <CourseGuideSection
        source="From your AI roadmap"
        guide={{
          kind: 'planned',
          term: 'SP2027',
          target: 7.8,
          expected: 6.4,
          tip: 'Short tip',
          guide: {
            approach: 'Work through the surplus-value formulas each week.',
            focus: ['Labor theory of value', 'Rate of surplus value'],
            scorePlan: 'Aim 8.5 on the Assignment (40%) so 7.0 on the final is enough.',
            weeklyHours: 3,
            resources: [{ title: 'Giáo trình Kinh tế chính trị Mác - Lênin', kind: 'book', note: 'definitions and formulas' }],
          },
        }}
      />,
    );
    expect(screen.getByText('How to study it', { selector: 'span' })).toBeInTheDocument();
    expect(screen.getByText('~3 h / week self-study')).toBeInTheDocument();
    expect(screen.getByText('Rate of surplus value')).toBeInTheDocument();
    expect(screen.getByText(/Aim 8.5 on the Assignment/)).toBeInTheDocument();
    expect(screen.getByText('Book')).toBeInTheDocument();
    expect(screen.getByText('From your AI roadmap')).toBeInTheDocument();
  });
});

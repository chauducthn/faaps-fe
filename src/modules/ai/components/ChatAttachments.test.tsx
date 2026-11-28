import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { ChatAttachments } from './ChatAttachments';

describe('ChatAttachments', () => {
  it('groups course resources and web results, and keeps only safe links', () => {
    render(
      <MemoryRouter>
        <ChatAttachments
          attachments={[
            { kind: 'SYLLABUS', title: 'JPD123 - Elementary Japanese 1-A1.2 (FLM syllabus)', url: 'https://flm.fpt.edu.vn/x', description: null, courseCode: 'JPD123' },
            { kind: 'PAGE', title: 'Learning plan for JPD123', url: '/student/learning-plan', description: 'Save tasks', courseCode: 'JPD123' },
            { kind: 'WEB', title: 'nhk.or.jp', url: 'https://vertexaisearch.cloud.google.com/redirect/abc', description: null, courseCode: null },
            { kind: 'WEB', title: 'bad', url: 'javascript:alert(1)', description: null, courseCode: null },
          ]}
        />
      </MemoryRouter>,
    );
    expect(screen.getByText('Course resources')).toBeInTheDocument();
    expect(screen.getByText('Found on the web')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /FLM syllabus/ })).toHaveAttribute('target', '_blank');
    expect(screen.getByRole('link', { name: /Learning plan for JPD123/ })).toHaveAttribute('href', '/student/learning-plan');
    expect(screen.queryByText('bad')).not.toBeInTheDocument();
  });

  it('renders nothing without attachments', () => {
    const { container } = render(<ChatAttachments attachments={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});

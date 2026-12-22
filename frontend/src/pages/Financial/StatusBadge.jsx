import React from 'react';
import styled from 'styled-components';
import { AlertTriangle, CalendarClock, CheckCircle, Clock, Search } from 'lucide-react';

const STATUS = {
    'PAGO': ['var(--bg-c6f6d5, #C6F6D5)', 'var(--fg-22543d, #22543D)', CheckCircle],
    'PENDENTE': ['var(--bg-fefcbf, #FEFCBF)', 'var(--fg-975a16, #975A16)', Clock],
    'EM ANÁLISE': ['var(--bg-ebf8ff, #EBF8FF)', 'var(--fg-2b6cb0, #2B6CB0)', Search],
    'AGENDADO': ['var(--bg-ebf8ff, #EBF8FF)', 'var(--fg-2b6cb0, #2B6CB0)', CalendarClock],
    'ATRASADO': ['var(--bg-fed7d7, #FED7D7)', 'var(--fg-9b2c2c, #9B2C2C)', AlertTriangle],
};

const Badge = styled.span`
  display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 6px;
  font-size: 11px; font-weight: bold; background: ${(p) => p.$bg}; color: ${(p) => p.$color};
`;

export default function StatusBadge({ status }) {
    const [bg, color, Icon] = STATUS[status] || ['var(--bg-edf2f7, #EDF2F7)', 'var(--fg-4a5568, #4A5568)'];
    return <Badge $bg={bg} $color={color}>{Icon && <Icon size={12} />} {status}</Badge>;
}

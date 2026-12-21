import React from 'react';
import styled from 'styled-components';
import { AlertTriangle, CalendarClock, CheckCircle, Clock, Search } from 'lucide-react';

const STATUS = {
    'PAGO': ['#C6F6D5', '#22543D', CheckCircle],
    'PENDENTE': ['#FEFCBF', '#B7791F', Clock],
    'EM ANÁLISE': ['#EBF8FF', '#2B6CB0', Search],
    'AGENDADO': ['#EBF8FF', '#2B6CB0', CalendarClock],
    'ATRASADO': ['#FED7D7', '#9B2C2C', AlertTriangle],
};

const Badge = styled.span`
  display: inline-flex; align-items: center; gap: 4px; padding: 4px 8px; border-radius: 6px;
  font-size: 11px; font-weight: bold; background: ${(p) => p.$bg}; color: ${(p) => p.$color};
`;

export default function StatusBadge({ status }) {
    const [bg, color, Icon] = STATUS[status] || ['#EDF2F7', '#4A5568'];
    return <Badge $bg={bg} $color={color}>{Icon && <Icon size={12} />} {status}</Badge>;
}

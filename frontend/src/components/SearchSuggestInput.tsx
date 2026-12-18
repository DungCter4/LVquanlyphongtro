import React, { useMemo, useState } from 'react';
import { AutoComplete, Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import {
  SearchSuggestionItem,
  filterAndRankSuggestions,
  getHighlightSegments,
} from '../utils/vietnameseSearch';

interface SearchSuggestInputProps {
  value: string;
  onChange: (value: string) => void;
  suggestions: SearchSuggestionItem[];
  placeholder?: string;
  style?: React.CSSProperties;
  size?: 'large' | 'middle' | 'small';
  maxSuggestions?: number;
  disabled?: boolean;
}

const renderHighlightedText = (text: string, query: string) => {
  const segments = getHighlightSegments(text, query);
  return segments.map((seg, idx) =>
    seg.match ? (
      <span
        key={idx}
        style={{
          color: '#1d4ed8',
          backgroundColor: '#dbeafe',
          fontWeight: 700,
          borderRadius: 2,
          padding: '0 1px',
        }}
      >
        {seg.text}
      </span>
    ) : (
      <React.Fragment key={idx}>{seg.text}</React.Fragment>
    )
  );
};

export const SearchSuggestInput: React.FC<SearchSuggestInputProps> = ({
  value,
  onChange,
  suggestions,
  placeholder = 'Tìm kiếm...',
  style,
  size,
  maxSuggestions = 8,
  disabled = false,
}) => {
  const [focused, setFocused] = useState(false);

  const matchedItems = useMemo(
    () => filterAndRankSuggestions(suggestions, value, maxSuggestions),
    [suggestions, value, maxSuggestions]
  );

  const options = useMemo(
    () =>
      matchedItems.map((item, idx) => ({
        value: item.value,
        key: `${item.value}-${item.subLabel || ''}-${idx}`,
        label: (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 10,
              padding: '2px 0',
            }}
          >
            <div style={{ minWidth: 0, flex: 1 }}>
              <div
                style={{
                  fontWeight: 500,
                  color: '#0f172a',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
              >
                {renderHighlightedText(item.label, value)}
              </div>
              {item.subLabel && (
                <div
                  style={{
                    fontSize: 12,
                    color: '#64748b',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {renderHighlightedText(item.subLabel, value)}
                </div>
              )}
            </div>
            {item.tag && (
              <span
                style={{
                  flexShrink: 0,
                  fontSize: 11,
                  fontWeight: 600,
                  color: '#1d4ed8',
                  background: '#eff6ff',
                  border: '1px solid #bfdbfe',
                  borderRadius: 6,
                  padding: '1px 7px',
                }}
              >
                {renderHighlightedText(item.tag, value)}
              </span>
            )}
          </div>
        ),
      })),
    [matchedItems, value]
  );

  return (
    <AutoComplete
      value={value}
      options={options}
      open={focused && value.trim().length > 0 && options.length > 0}
      filterOption={false}
      style={{ width: '100%', ...style }}
      disabled={disabled}
      onChange={(next) => onChange(next ?? '')}
      onSelect={(selected) => {
        onChange(selected);
        setFocused(false);
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      popupMatchSelectWidth={false}
      styles={{ popup: { root: { minWidth: 300, maxWidth: 460 } } }}
    >
      <Input
        prefix={<SearchOutlined style={{ color: '#94a3b8' }} />}
        placeholder={placeholder}
        allowClear
        size={size}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            setFocused(false);
          } else if (!focused) {
            setFocused(true);
          }
        }}
      />
    </AutoComplete>
  );
};

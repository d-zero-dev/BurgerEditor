import type { Meta, StoryObj } from '@storybook/react-vite';
import type { ComponentProps } from 'react';

import { Tabs } from '@burger-editor/client/ui';
import { useState } from 'react';
import { fn } from 'storybook/test';

/**
 * 選択を state で持ち、タブパネルも描く。キー操作は選択が移らないと確かめられない
 * @param props - `Tabs` の props。`current` は最初の選択
 */
function TabsStory(props: ComponentProps<typeof Tabs>) {
	const [current, setCurrent] = useState(props.current);
	return (
		<>
			<Tabs
				{...props}
				current={current}
				onChange={(index) => {
					props.onChange(index);
					setCurrent(index);
				}}
			/>
			<div
				id={props.contentId}
				role="tabpanel"
				aria-labelledby={props.createTabId(current)}
				tabIndex={0}>
				{current + 1} 番目のタブの内容
			</div>
		</>
	);
}

const meta = {
	title: 'Client/Components/Tabs',
	component: Tabs,
	// Controls で current を変えたら、state を作り直す
	render: (args) => <TabsStory key={args.current} {...args} />,
	args: {
		onChange: fn(),
	},
} satisfies Meta<typeof Tabs>;

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
	args: {
		current: 0,
		contentId: 'tab-content',
		label: '画像の切り替え',
		createTabId: (index) => `tab-${index}`,
		length: 3,
	},
};

export const CustomLabel: Story = {
	args: {
		current: 1,
		contentId: 'tab-content-custom',
		label: 'パターンの切り替え',
		createTabId: (index) => `tab-custom-${index}`,
		length: 3,
		createLabel: (index) => `パターン${index + 1}`,
	},
};

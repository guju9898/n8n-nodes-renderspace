import type {
	IAuthenticateGeneric,
	ICredentialTestRequest,
	ICredentialType,
	Icon,
	INodeProperties,
} from 'n8n-workflow';

export class RenderspaceApi implements ICredentialType {
	name = 'renderspaceApi';

	displayName = 'Renderspace API';

	icon: Icon = {
		light: 'file:renderspace.svg',
		dark: 'file:renderspace.dark.svg',
	};

	documentationUrl = 'https://www.renderspace.ai/developers';

	properties: INodeProperties[] = [
		{
			displayName: 'API Key',
			name: 'apiKey',
			type: 'string',
			typeOptions: { password: true },
			default: '',
			required: true,
			description:
				'Your Renderspace API key (starts with rs_live_). Create one from a Professional or Business account under Profile → API Keys.',
		},
	];

	authenticate: IAuthenticateGeneric = {
		type: 'generic',
		properties: {
			headers: {
				Authorization: '=Bearer {{$credentials.apiKey}}',
			},
		},
	};

	test: ICredentialTestRequest = {
		request: {
			baseURL: 'https://www.renderspace.ai/api/v1',
			url: '/credits',
			method: 'GET',
		},
	};
}

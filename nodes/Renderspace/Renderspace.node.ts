import type {
	IDataObject,
	IExecuteFunctions,
	IHttpRequestOptions,
	INodeExecutionData,
	INodeType,
	INodeTypeDescription,
	JsonObject,
} from 'n8n-workflow';
import { jsonParse, NodeApiError, NodeConnectionTypes, NodeOperationError } from 'n8n-workflow';

const API_BASE_URL = 'https://www.renderspace.ai/api/v1';

export class Renderspace implements INodeType {
	description: INodeTypeDescription = {
		displayName: 'Renderspace',
		name: 'renderspace',
		icon: {
			light: 'file:renderspace.svg',
			dark: 'file:renderspace.dark.svg',
		},
		group: ['transform'],
		version: 1,
		subtitle: '={{$parameter["operation"] + ": " + $parameter["resource"]}}',
		description:
			'Turn a job-site photo into a photorealistic design concept in about 30 seconds with the Renderspace API',
		defaults: {
			name: 'Renderspace',
		},
		usableAsTool: true,
		inputs: [NodeConnectionTypes.Main],
		outputs: [NodeConnectionTypes.Main],
		credentials: [
			{
				name: 'renderspaceApi',
				required: true,
			},
		],
		properties: [
			{
				displayName: 'Resource',
				name: 'resource',
				type: 'options',
				noDataExpression: true,
				options: [
					{
						name: 'Render',
						value: 'render',
					},
					{
						name: 'Credit',
						value: 'credit',
					},
				],
				default: 'render',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['render'],
					},
				},
				options: [
					{
						name: 'Create',
						value: 'create',
						description: 'Create a render from a job-site photo URL',
						action: 'Create a render',
					},
					{
						name: 'Get',
						value: 'get',
						description: 'Get a single render by its ID',
						action: 'Get a render',
					},
					{
						name: 'List',
						value: 'list',
						description: 'List recent renders',
						action: 'List renders',
					},
				],
				default: 'create',
			},
			{
				displayName: 'Operation',
				name: 'operation',
				type: 'options',
				noDataExpression: true,
				displayOptions: {
					show: {
						resource: ['credit'],
					},
				},
				options: [
					{
						name: 'Get',
						value: 'get',
						description: 'Get the plan and credit balance of the connected account',
						action: 'Get credit balance',
					},
				],
				default: 'get',
			},
			{
				displayName: 'Space Type',
				name: 'spaceType',
				type: 'options',
				options: [
					{
						name: 'Landscape',
						value: 'landscape',
					},
					{
						name: 'Exterior',
						value: 'exterior',
					},
					{
						name: 'Interior',
						value: 'interior',
					},
				],
				default: 'landscape',
				required: true,
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['create'],
					},
				},
				description: 'The kind of space shown in the photo',
			},
			{
				displayName: 'Image URL',
				name: 'imageUrl',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['create'],
					},
				},
				description: 'Publicly reachable URL of the job-site photo to render from',
				placeholder: 'https://example.com/yard.jpg',
			},
			{
				displayName: 'Instruction',
				name: 'instruction',
				type: 'string',
				typeOptions: {
					rows: 4,
				},
				default: '',
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['create'],
					},
				},
				description:
					'Natural-language design brief, for example "Modern backyard with a linear pool, warm evening lighting, and tropical planting"',
				placeholder: 'Modern backyard with a linear pool and warm evening lighting',
			},
			{
				displayName: 'Additional Fields',
				name: 'additionalFields',
				type: 'collection',
				placeholder: 'Add Field',
				default: {},
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['create'],
					},
				},
				options: [
					{
						displayName: 'Idempotency Key',
						name: 'idempotencyKey',
						type: 'string',
						default: '',
						description:
							'Optional key to safely retry a create: reusing a key returns the prior render instead of charging again',
					},
					{
						displayName: 'Options (JSON)',
						name: 'optionsJson',
						type: 'string',
						default: '',
						description: 'Optional structured options object, as a JSON string',
						placeholder: '{"style": "modern"}',
					},
					{
						displayName: 'Prompt',
						name: 'prompt',
						type: 'string',
						default: '',
						description: 'Optional full prompt override',
					},
					{
						displayName: 'Realism',
						name: 'realism',
						type: 'number',
						typeOptions: {
							minValue: 0,
							maxValue: 100,
						},
						default: 50,
						description: 'How realistic the render should look, from 0 to 100',
					},
				],
			},
			{
				displayName: 'Render ID',
				name: 'renderId',
				type: 'string',
				default: '',
				required: true,
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['get'],
					},
				},
				description: 'The ID (UUID) of the render to fetch',
				placeholder: 'e.g. 9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d',
			},
			{
				displayName: 'Limit',
				name: 'limit',
				type: 'number',
				typeOptions: {
					minValue: 1,
					maxValue: 100,
				},
				default: 50,
				displayOptions: {
					show: {
						resource: ['render'],
						operation: ['list'],
					},
				},
				description: 'Max number of results to return',
			},
		],
	};

	async execute(this: IExecuteFunctions): Promise<INodeExecutionData[][]> {
		const items = this.getInputData();
		const returnData: INodeExecutionData[] = [];
		const resource = this.getNodeParameter('resource', 0) as string;
		const operation = this.getNodeParameter('operation', 0) as string;

		const supportedOperations: Record<string, string[]> = {
			render: ['create', 'get', 'list'],
			credit: ['get'],
		};
		if (!supportedOperations[resource]?.includes(operation)) {
			throw new NodeOperationError(
				this.getNode(),
				`The operation "${operation}" on resource "${resource}" is not supported`,
			);
		}

		for (let itemIndex = 0; itemIndex < items.length; itemIndex++) {
			try {
				let requestOptions: IHttpRequestOptions;
				let splitIntoItems = false;

				if (resource === 'render' && operation === 'create') {
					const body: IDataObject = {
						space_type: this.getNodeParameter('spaceType', itemIndex) as string,
						image_url: this.getNodeParameter('imageUrl', itemIndex) as string,
					};
					const instruction = this.getNodeParameter('instruction', itemIndex) as string;
					if (instruction) {
						body.instruction = instruction;
					}
					const additionalFields = this.getNodeParameter(
						'additionalFields',
						itemIndex,
					) as IDataObject;
					if (additionalFields.prompt) {
						body.prompt = additionalFields.prompt;
					}
					if (additionalFields.realism !== undefined) {
						body.realism = additionalFields.realism;
					}
					if (additionalFields.idempotencyKey) {
						body.idempotency_key = additionalFields.idempotencyKey;
					}
					if (additionalFields.optionsJson) {
						body.options = jsonParse(additionalFields.optionsJson as string, {
							errorMessage: 'Options (JSON) is not valid JSON',
						}) as IDataObject;
					}
					requestOptions = {
						method: 'POST',
						baseURL: API_BASE_URL,
						url: '/renders',
						body,
						json: true,
					};
				} else if (resource === 'render' && operation === 'get') {
					const renderId = this.getNodeParameter('renderId', itemIndex) as string;
					requestOptions = {
						method: 'GET',
						baseURL: API_BASE_URL,
						url: `/renders/${renderId}`,
						json: true,
					};
				} else if (resource === 'render' && operation === 'list') {
					const limit = this.getNodeParameter('limit', itemIndex) as number;
					requestOptions = {
						method: 'GET',
						baseURL: API_BASE_URL,
						url: '/renders',
						qs: { limit },
						json: true,
					};
					splitIntoItems = true;
				} else {
					// resource === 'credit' && operation === 'get' (validated above)
					requestOptions = {
						method: 'GET',
						baseURL: API_BASE_URL,
						url: '/credits',
						json: true,
					};
				}

				const responseData = (await this.helpers.httpRequestWithAuthentication.call(
					this,
					'renderspaceApi',
					requestOptions,
				)) as IDataObject | IDataObject[];

				if (splitIntoItems) {
					const listData = ((responseData as IDataObject).data ?? []) as IDataObject[];
					for (const entry of listData) {
						returnData.push({ json: entry, pairedItem: { item: itemIndex } });
					}
				} else {
					returnData.push({
						json: responseData as IDataObject,
						pairedItem: { item: itemIndex },
					});
				}
			} catch (error) {
				if (this.continueOnFail()) {
					returnData.push({
						json: { error: (error as Error).message },
						pairedItem: { item: itemIndex },
					});
					continue;
				}
				throw new NodeApiError(this.getNode(), error as JsonObject, { itemIndex });
			}
		}

		return [returnData];
	}
}

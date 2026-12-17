import { mkdir, readFile, readdir, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import {
  parseProposal,
  serializeProposal,
  REVIEW_REQUEST_FORMAT,
  PROPOSAL_VERSION,
  type LayoutProposal,
  type ReviewRequest,
} from '@wireframeprompter/core';

const PROPOSAL_SUFFIX = '.wireframeprompter-proposal.json';

function assertProposalId(id: string): void {
  if (!/^[a-zA-Z0-9-]+$/.test(id))
    throw new Error('Некорректный идентификатор предложения.');
}

export class ProposalStore {
  readonly root: string;
  readonly directory: string;
  readonly proposalsDirectory: string;
  readonly reviewRequestPath: string;

  constructor(workspaceRoot: string) {
    this.root = workspaceRoot;
    this.directory = join(workspaceRoot, '.wireframeprompter');
    this.proposalsDirectory = join(this.directory, 'proposals');
    this.reviewRequestPath = join(this.directory, 'review-request.json');
  }

  filePath(id: string): string {
    assertProposalId(id);
    return join(this.proposalsDirectory, `${id}${PROPOSAL_SUFFIX}`);
  }

  private async atomicWrite(path: string, content: string): Promise<void> {
    const temporary = `${path}.${process.pid}.tmp`;
    await writeFile(temporary, content, 'utf8');
    await rename(temporary, path);
  }

  async save(proposal: LayoutProposal): Promise<void> {
    await mkdir(this.proposalsDirectory, { recursive: true });
    await this.atomicWrite(
      this.filePath(proposal.id),
      serializeProposal(proposal),
    );
  }

  async get(id: string): Promise<LayoutProposal> {
    try {
      return parseProposal(await readFile(this.filePath(id), 'utf8'));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        throw new Error(`Предложение ${id} не найдено.`);
      }
      throw error;
    }
  }

  async list(): Promise<LayoutProposal[]> {
    let names: string[];
    try {
      names = await readdir(this.proposalsDirectory);
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') return [];
      throw error;
    }
    const proposals = await Promise.all(
      names
        .filter((name) => name.endsWith(PROPOSAL_SUFFIX))
        .map(async (name) => {
          const source = await readFile(
            join(this.proposalsDirectory, name),
            'utf8',
          );
          return parseProposal(source);
        }),
    );
    return proposals.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }

  async requestReview(
    proposalIds: string[],
    note = '',
  ): Promise<ReviewRequest> {
    proposalIds.forEach(assertProposalId);
    const request: ReviewRequest = {
      format: REVIEW_REQUEST_FORMAT,
      version: PROPOSAL_VERSION,
      proposalIds,
      note,
      createdAt: new Date().toISOString(),
    };
    await mkdir(this.directory, { recursive: true });
    await this.atomicWrite(
      this.reviewRequestPath,
      JSON.stringify(request, null, 2),
    );
    return request;
  }

  async readReviewRequest(): Promise<ReviewRequest | null> {
    try {
      const value = JSON.parse(
        await readFile(this.reviewRequestPath, 'utf8'),
      ) as Partial<ReviewRequest>;
      if (
        value.format !== REVIEW_REQUEST_FORMAT ||
        value.version !== PROPOSAL_VERSION ||
        !Array.isArray(value.proposalIds) ||
        !value.proposalIds.every((id) => typeof id === 'string')
      )
        return null;
      return value as ReviewRequest;
    } catch {
      return null;
    }
  }
}

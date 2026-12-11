/** GitHub's refusal, as what is wrong and what fixes it. */
export function dispatchRefusal(status: number, detail: string): string {
  const prefix = "Alignment is unavailable right now:";
  switch (status) {
    case 401:
      return `${prefix} this deployment's GitHub token has expired or been revoked. Renew ALIGN_GITHUB_TOKEN and redeploy.`;
    case 403:
      return /rate limit/i.test(detail)
        ? `${prefix} GitHub's rate limit was hit. Try again in a few minutes.`
        : `${prefix} the GitHub token is not allowed to start runs. It needs Contents: read and write on ALIGN_GITHUB_REPO.`;
    case 404:
      return `${prefix} GitHub can't find ALIGN_GITHUB_REPO, or the token has no access to it.`;
    default:
      return `${prefix} GitHub answered ${status}. ${detail.slice(0, 200)}`.trim();
  }
}

import assert from 'node:assert/strict';
import test from 'node:test';
import { CampaignScore } from './CampaignScore.ts';

void test('retry discards only the current level score and preserves progress', () => {
  const campaign = new CampaignScore();
  campaign.addAttemptPoints(120);
  campaign.completeLevel();

  campaign.addAttemptPoints(45);
  campaign.retryLevel();

  assert.equal(campaign.score, 120);
  assert.equal(campaign.completedLevels, 1);

  campaign.addAttemptPoints(30);
  campaign.completeLevel();

  assert.equal(campaign.score, 150);
  assert.equal(campaign.completedLevels, 2);
});

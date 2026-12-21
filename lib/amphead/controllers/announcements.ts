import { Router } from 'express';
import Announcement from '../models/Announcement';
import { PublicAnnouncement } from '../types/types';
import { requireClientAuth } from '../../auth/middleware/ensure-auth';
import { authErrorHandler, HttpError } from '../../auth/utils/errors';

// Reads are public (landing page and News); writes need an Amphead login.
// AMPHEAD_ORIGINS lists the site origins allowed to write with the session cookie.
const requireAmpheadAuth = requireClientAuth('amphead', 'AMPHEAD_ORIGINS');

const orNotFound = <T>(value: T | null): T => {
  if(!value) throw new HttpError(404, 'Announcement not found');
  return value;
};

export default Router()
  .post('/', requireAmpheadAuth, (req, res, next) => {
    Announcement
      .insert(req.body)
      .then((announcement: PublicAnnouncement) => res.send(announcement))
      .catch(next);
  })

  .get('/', (req, res, next) => {
    Announcement
      .find()
      .then(announcements => res.send(announcements))
      .catch(next);
  })

  .get('/:id', (req, res, next) => {
    Announcement
      .findById(req.params.id)
      .then(orNotFound)
      .then(announcement => res.send(announcement))
      .catch(next);
  })

  .put('/:id', requireAmpheadAuth, (req, res, next) => {
    Announcement
      .update(req.params.id, req.body)
      .then(orNotFound)
      .then(announcement => res.send(announcement))
      .catch(next);
  })

  .delete('/:id', requireAmpheadAuth, (req, res, next) => {
    Announcement
      .delete(req.params.id)
      .then(orNotFound)
      .then(announcement => res.send(announcement))
      .catch(next);
  })

  .use(authErrorHandler);

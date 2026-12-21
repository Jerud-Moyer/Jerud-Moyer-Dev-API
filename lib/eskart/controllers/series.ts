import { Router } from 'express';
import Series from '../models/Series';
import deleteJpg from '../middleware/jpg-delete';
import ArtWorkService from '../services/artwork-service';
import { requireClientAuth } from '../../auth/middleware/ensure-auth';
import { authErrorHandler } from '../../auth/utils/errors';

// Reads are public (the portfolio site); writes need an eskart login. Auth runs
// before the upload/delete middleware so unauthenticated requests never touch
// image storage. Eskart sends bearer tokens, so ESKART_ORIGINS can stay unset
// (which keeps cookie-authenticated writes refused).
const requireEskartAuth = requireClientAuth('eskart', 'ESKART_ORIGINS');

export default Router()
  .get('/', (req, res, next) => {
    Series.getAllSeries()
      .then(series => res.send(series))
      .catch(next);
  })

  .post('/', requireEskartAuth, (req, res) => {
    Series.insert(req.body.series)
      .then(series => res.send(series))
      .catch(err => res.status(500).json(err));
  })

  .post('/update', requireEskartAuth, (req, res) => {
    Series.updateSeries(req.body.series)
      .then(series => res.send(series))
      .catch(err => res.status(500).json(err));
  })

  .delete('/', requireEskartAuth, deleteJpg, (req, res) => {
    ArtWorkService.deleteArtWorks(req.body.images)
      .then(images => {
        Series.deleteSeries((req.body as any).series.id)
          .then(series => res.send({
            series,
            images
          }));
      });
  })

  .use(authErrorHandler);

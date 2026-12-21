import { Router } from 'express';
import imageUpload from '../middleware/image-upload';
import deleteJpg from '../middleware/jpg-delete';
import updatePublicId from '../middleware/image-name-update';
import Artwork from'../models/Artwork';
import ArtWorkService from'../services/artwork-service';
import { requireClientAuth } from '../../auth/middleware/ensure-auth';
import { authErrorHandler } from '../../auth/utils/errors';

// Reads are public (the portfolio site); writes need an eskart login. Auth runs
// before the upload/delete middleware so unauthenticated requests never touch
// image storage. Eskart sends bearer tokens, so ESKART_ORIGINS can stay unset
// (which keeps cookie-authenticated writes refused).
const requireEskartAuth = requireClientAuth('eskart', 'ESKART_ORIGINS');

export default Router()
  .get('/', (req, res, next) => {

    Artwork.getAllWorks()
      .then(works => res.send(works))
      .catch(next);
  })

  .put('/featured', requireEskartAuth, (req, res, next) => {

    const updatedFeatured = ArtWorkService.updateFeatured(req.body.featureUpdateImages);
    res.send({
      updatedFeatured
    })
  })

  .post('/', requireEskartAuth, imageUpload, (req, res) => {
    const imageData = req.body.imageData;
    Artwork.insert(imageData)
      .then(val => res.send(val))
      .catch(err => console.log(`insert err => ${err}`));
  })

  .put('/:id', requireEskartAuth, updatePublicId, (req, res) => {

    const imageInfo = req.body.data.image;
    const id = Number(req.params.id);
    Artwork.updateArtWork(id, imageInfo)
      .then(data => res.send(data))
      .catch(err => console.log(err));
  })

  .delete('/', requireEskartAuth, deleteJpg,  (req, res) => {

    ArtWorkService.deleteArtWorks(req.body.images)
      .then(deletedImages => res.send(deletedImages))
      .catch(err => console.log(err));
  })

  .use(authErrorHandler);

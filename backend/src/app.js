const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const compression = require('compression');
const cookieParser = require('cookie-parser');
const mongoSanitize = require('express-mongo-sanitize');
const hpp = require('hpp');
const xss = require('xss-clean');
const swaggerUi = require('swagger-ui-express');

const env = require('./config/env');
const loggerMiddleware = require('./middleware/loggerMiddleware');
const rateLimiter = require('./middleware/rateLimiter');
const errorMiddleware = require('./middleware/errorMiddleware');
const notFound = require('./middleware/notFound');
const swaggerSpec = require('./docs/swagger');

const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const appointmentRoutes = require('./routes/appointmentRoutes');
const availabilityRoutes = require('./routes/availabilityRoutes');
const consultationRoutes = require('./routes/consultationRoutes');
const prescriptionRoutes = require('./routes/prescriptionRoutes');
const medicalRecordRoutes = require('./routes/medicalRecordRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const reschedulerRoutes = require('./routes/reschedulerRoutes');

const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(cors({ origin: env.corsOrigin === '*' ? true : env.corsOrigin, credentials: true }));
app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(mongoSanitize());
app.use(xss());
app.use(hpp());
app.use(loggerMiddleware);
app.use(rateLimiter);

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'smart-clinic-backend' }));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1', userRoutes);
app.use('/api/v1/appointments', appointmentRoutes);
app.use('/api/v1', availabilityRoutes);
app.use('/api/v1', consultationRoutes);
app.use('/api/v1', prescriptionRoutes);
app.use('/api/v1', medicalRecordRoutes);
app.use('/api/v1', notificationRoutes);
app.use('/api/v1', reschedulerRoutes);

app.use(notFound);
app.use(errorMiddleware);

module.exports = app;

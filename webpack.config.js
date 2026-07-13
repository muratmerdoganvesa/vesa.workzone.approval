const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const CopyWebpackPlugin = require('copy-webpack-plugin');

const shellOrigins = (process.env.SHELL_ORIGINS || 'http://localhost:8080,https://workzone.vesa-tech.com')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const frameAncestors = ["'self'", ...shellOrigins].join(' ');

module.exports = {
  entry: './src/index.tsx',
  output: {
    path: path.resolve(__dirname, 'dist'),
    filename: 'main.js',
    clean: true,
    publicPath: '/',
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js', '.json'],
  },
  module: {
    rules: [
      {
        test: /\.tsx?$/,
        use: {
          loader: 'ts-loader',
          options: {
            onlyCompileBundledFiles: true,
          },
        },
        exclude: /node_modules/,
      },
      {
        test: /\.css$/,
        use: ['style-loader', 'css-loader'],
      },
    ],
  },
  plugins: [
    new HtmlWebpackPlugin({
      template: path.resolve(__dirname, 'public/index.html'),
      filename: 'index.html',
      inject: 'body',
      scriptLoading: 'blocking',
    }),
    new CopyWebpackPlugin({
      patterns: [
        {
          from: path.resolve(__dirname, 'public'),
          to: '.',
          globOptions: { ignore: ['**/index.html'] },
        },
      ],
    }),
  ],
  devServer: {
    port: 8084,
    hot: true,
    historyApiFallback: true,
    static: [{ directory: path.resolve(__dirname, 'public') }],
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Content-Security-Policy': `frame-ancestors ${frameAncestors}`,
    },
    proxy: [
      {
        context: ['/api'],
        target: 'https://api.vesa-tech.com',
        changeOrigin: true,
        secure: true,
      },
    ],
  },
  devtool: 'source-map',
};

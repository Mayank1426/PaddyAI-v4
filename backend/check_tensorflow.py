import tensorflow as tf

print("TensorFlow version:")
print(tf.__version__)

print("GPU available:")
print(tf.config.list_physical_devices("GPU"))
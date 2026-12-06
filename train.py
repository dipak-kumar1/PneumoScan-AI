import os
import sys
import argparse
import numpy as np
import kagglehub
import tensorflow as tf
import matplotlib.pyplot as plt
import seaborn as sns
from tensorflow.keras.preprocessing.image import ImageDataGenerator
from tensorflow.keras.applications import MobileNetV2
from tensorflow.keras.models import Model
from tensorflow.keras.layers import GlobalAveragePooling2D, Dense, Dropout
from tensorflow.keras.optimizers import Adam
from tensorflow.keras.callbacks import EarlyStopping, ReduceLROnPlateau, ModelCheckpoint
from sklearn.metrics import classification_report, confusion_matrix, roc_curve, roc_auc_score
from sklearn.utils.class_weight import compute_class_weight

def parse_args():
    parser = argparse.ArgumentParser(description="Train MobileNetV2 Pneumonia Detection Model with Balanced Class Weights")
    parser.add_argument("--epochs", type=int, default=8, help="Number of epochs to train (default: 8)")
    parser.add_argument("--batch-size", type=int, default=32, help="Batch size (default: 32)")
    return parser.parse_args()

def main():
    args = parse_args()
    print("=" * 65)
    print("Chest X-Ray Pneumonia Detection - Class-Balanced Training Pipeline")
    print(f"Configuration: Epochs={args.epochs}, Batch Size={args.batch_size}")
    print("=" * 65)

    # 1. Dataset path
    print("\n[Step 1/6] Locating dataset via kagglehub...")
    dataset_path = kagglehub.dataset_download("paultimothymooney/chest-xray-pneumonia")
    print(f"Dataset path: {dataset_path}")

    possible_dirs = [
        os.path.join(dataset_path, 'chest_xray', 'chest_xray'),
        os.path.join(dataset_path, 'chest_xray'),
        dataset_path
    ]
    base_dir = None
    for p in possible_dirs:
        if os.path.isdir(os.path.join(p, 'train')):
            base_dir = p
            break

    if not base_dir:
        raise FileNotFoundError(f"Could not locate 'train' folder in {dataset_path}")

    print(f"Base directory: {base_dir}")
    train_dir = os.path.join(base_dir, 'train')
    test_dir = os.path.join(base_dir, 'test')

    img_width, img_height = 150, 150
    batch_size = args.batch_size

    # 2. Data Generators
    print("\n[Step 2/6] Initializing ImageDataGenerators with Data Augmentation...")
    train_datagen = ImageDataGenerator(
        rescale=1.0 / 255,
        rotation_range=15,
        width_shift_range=0.1,
        height_shift_range=0.1,
        zoom_range=0.15,
        horizontal_flip=True,
        fill_mode='nearest',
        validation_split=0.2
    )

    test_datagen = ImageDataGenerator(rescale=1.0 / 255)

    train_generator = train_datagen.flow_from_directory(
        train_dir,
        target_size=(img_width, img_height),
        batch_size=batch_size,
        class_mode='binary',
        subset='training',
        shuffle=True
    )

    validation_generator = train_datagen.flow_from_directory(
        train_dir,
        target_size=(img_width, img_height),
        batch_size=batch_size,
        class_mode='binary',
        subset='validation',
        shuffle=False
    )

    test_generator = test_datagen.flow_from_directory(
        test_dir,
        target_size=(img_width, img_height),
        batch_size=batch_size,
        class_mode='binary',
        shuffle=False
    )

    # Compute Balanced Class Weights
    class_weights_arr = compute_class_weight(
        class_weight='balanced',
        classes=np.unique(train_generator.classes),
        y=train_generator.classes
    )
    class_weights = dict(enumerate(class_weights_arr))
    print("\n⚖️ Balanced Class Weights applied to counter class imbalance:")
    for cls_idx, weight in class_weights.items():
        cls_name = list(train_generator.class_indices.keys())[cls_idx]
        count = int(np.sum(train_generator.classes == cls_idx))
        print(f"  • {cls_name} (Class {cls_idx}): {count} images -> Weight multiplier: {weight:.3f}")

    # 3. Model Architecture
    print("\n[Step 3/6] Building MobileNetV2 Transfer Learning Architecture...")
    base_model = MobileNetV2(
        weights='imagenet',
        include_top=False,
        input_shape=(img_width, img_height, 3)
    )
    base_model.trainable = False

    x = base_model.output
    x = GlobalAveragePooling2D()(x)
    x = Dense(128, activation='relu')(x)
    x = Dropout(0.5)(x)
    predictions = Dense(1, activation='sigmoid')(x)

    transfer_model = Model(inputs=base_model.input, outputs=predictions)
    transfer_model.compile(
        loss='binary_crossentropy',
        optimizer=Adam(learning_rate=0.0001),
        metrics=['accuracy']
    )

    # 4. Callbacks & Training
    print(f"\n[Step 4/6] Training model for up to {args.epochs} epoch(s)...")
    model_save_path = 'improved_cnn_model.h5'

    checkpoint = ModelCheckpoint(
        model_save_path,
        monitor='val_accuracy',
        save_best_only=True,
        mode='max',
        verbose=1
    )

    early_stopping = EarlyStopping(
        monitor='val_loss',
        patience=5,
        restore_best_weights=True,
        verbose=1
    )

    reduce_lr = ReduceLROnPlateau(
        monitor='val_loss',
        factor=0.5,
        patience=2,
        min_lr=1e-7,
        verbose=1
    )

    steps_per_epoch = int(np.ceil(train_generator.samples / train_generator.batch_size))
    val_steps = int(np.ceil(validation_generator.samples / validation_generator.batch_size))

    history = transfer_model.fit(
        train_generator,
        steps_per_epoch=steps_per_epoch,
        epochs=args.epochs,
        validation_data=validation_generator,
        validation_steps=val_steps,
        class_weight=class_weights,
        callbacks=[checkpoint, early_stopping, reduce_lr]
    )

    # Load BEST model checkpoint
    if os.path.exists(model_save_path):
        transfer_model = tf.keras.models.load_model(model_save_path)
        print(f"\n✅ Peak model weights loaded from checkpoint: {os.path.abspath(model_save_path)}")

    # 5. Save Plots to screenshots/
    print("\n[Step 5/6] Updating training and evaluation plots...")
    os.makedirs('screenshots', exist_ok=True)

    # Accuracy Plot
    plt.figure(figsize=(8, 5))
    plt.plot(history.history['accuracy'], label='Training Accuracy', color='#0284c7', lw=2)
    plt.plot(history.history['val_accuracy'], label='Validation Accuracy', color='#10b981', lw=2)
    plt.title('Training vs Validation Accuracy (Class Balanced)', fontsize=13, fontweight='bold')
    plt.xlabel('Epoch', fontsize=11)
    plt.ylabel('Accuracy', fontsize=11)
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join('screenshots', 'training-accuracy.png'), dpi=150)
    plt.close()

    # Loss Plot
    plt.figure(figsize=(8, 5))
    plt.plot(history.history['loss'], label='Training Loss', color='#0284c7', lw=2)
    plt.plot(history.history['val_loss'], label='Validation Loss', color='#ef4444', lw=2)
    plt.title('Training vs Validation Loss', fontsize=13, fontweight='bold')
    plt.xlabel('Epoch', fontsize=11)
    plt.ylabel('Loss', fontsize=11)
    plt.legend()
    plt.grid(True, linestyle='--', alpha=0.5)
    plt.tight_layout()
    plt.savefig(os.path.join('screenshots', 'training-loss.png'), dpi=150)
    plt.close()

    # 6. Evaluation on Test Set
    print("\n[Step 6/6] Evaluating on Unseen Test Set (624 Images)...")
    test_steps = int(np.ceil(test_generator.samples / test_generator.batch_size))
    test_loss, test_acc = transfer_model.evaluate(test_generator, steps=test_steps)
    print(f"\n⭐ Final Balanced Test Accuracy: {test_acc * 100:.2f}%")
    print(f"⭐ Final Test Loss: {test_loss:.4f}")

    test_generator.reset()
    preds = transfer_model.predict(test_generator, steps=test_steps)
    y_pred = (preds > 0.5).astype(int).flatten()
    y_true = test_generator.classes

    report = classification_report(y_true, y_pred, target_names=list(test_generator.class_indices.keys()))
    print("\n📋 Detailed Classification Report:")
    print(report)

    # ROC AUC
    auc = roc_auc_score(y_true, preds)
    print(f"⭐ ROC-AUC Score: {auc:.4f}")

    # Confusion Matrix Plot
    cm = confusion_matrix(y_true, y_pred)
    plt.figure(figsize=(6, 5))
    sns.heatmap(
        cm,
        annot=True,
        fmt='d',
        cmap='Blues',
        xticklabels=list(test_generator.class_indices.keys()),
        yticklabels=list(test_generator.class_indices.keys()),
        cbar=True
    )
    plt.title(f'Test Confusion Matrix (Accuracy: {test_acc*100:.1f}%)', fontsize=12, fontweight='bold')
    plt.xlabel('Predicted Class', fontsize=11)
    plt.ylabel('True Class', fontsize=11)
    plt.tight_layout()
    plt.savefig(os.path.join('screenshots', 'confusion-matrix.png'), dpi=150)
    plt.close()

    print("\nUpdated plots saved to screenshots/:")
    print(" - screenshots/training-accuracy.png")
    print(" - screenshots/training-loss.png")
    print(" - screenshots/confusion-matrix.png")
    print("\nTraining completed successfully! Server can reload the new model.")

if __name__ == '__main__':
    main()

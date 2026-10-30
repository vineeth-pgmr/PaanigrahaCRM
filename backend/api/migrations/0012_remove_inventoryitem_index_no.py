from django.db import migrations


class Migration(migrations.Migration):

    dependencies = [
        ('api', '0011_inventoryitem'),
    ]

    operations = [
        migrations.RemoveField(
            model_name='inventoryitem',
            name='index_no',
        ),
        migrations.AlterModelOptions(
            name='inventoryitem',
            options={'ordering': ('id',)},
        ),
    ]
